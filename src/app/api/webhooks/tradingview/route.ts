import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateWebhookPayload } from "@/lib/signal-registry.schema";
import { generateSmartStrikes, scoreToGrade, scoreToQuality } from "@/lib/signal-registry.utils";

const minimumAcceptedScore = Number(process.env.EDGEFLOW_MIN_SIGNAL_SCORE ?? 60);
const gradeMap: Record<string, string> = {
  "A+": "A_PLUS",
  A: "A",
  "B+": "B_PLUS",
  B: "B",
  "C+": "C_PLUS",
  C: "C",
};

function idempotencyKey(payload: Record<string, unknown>) {
  const raw = [
    payload.ticker,
    payload.signal,
    payload.entry,
    payload.score,
    payload.timestamp,
    payload.traderId ?? "",
  ].join("|");
  return createHash("sha256").update(raw).digest("hex");
}

function toPrismaGrade(score: number, raw?: string) {
  return gradeMap[raw ?? ""] ?? gradeMap[scoreToGrade(score)] ?? "C";
}

function toPrismaQuality(score: number, raw?: string) {
  const normalized = raw?.toUpperCase();
  if (normalized && ["ELITE", "STRONG", "MODERATE", "WEAK", "SKIP"].includes(normalized)) {
    return normalized;
  }
  return scoreToQuality(score);
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "tradingview-webhook",
    accepts: "POST",
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`tradingview:${ip}`, { limit: 120, windowMs: 60_000 });
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const raw = await req.json().catch(() => null);
  const validated = validateWebhookPayload(raw);
  if (!validated.success) {
    return NextResponse.json({ error: "Invalid webhook payload", details: validated.errors }, { status: 400 });
  }

  const payload = validated.data;
  const tokenKey = payload.token ?? payload.secret ?? "anonymous";
  const tokenLimit = checkRateLimit(`tradingview-token:${tokenKey}`, { limit: 60, windowMs: 60_000 });
  if (!tokenLimit.allowed) {
    return NextResponse.json({ error: "Webhook token rate limit exceeded" }, { status: 429 });
  }

  const { authenticateWebhookRequest, generateSignalIdSafe } = await import("@/lib/signal-sequence");
  const auth = await authenticateWebhookRequest({ token: payload.token, secret: payload.secret });
  if (!auth.valid) {
    return NextResponse.json({ error: "Unauthorized webhook", reason: auth.reason }, { status: 401 });
  }

  const traderId = auth.userId ?? payload.traderId ?? auth.defaultTraderId;
  if (!traderId) {
    return NextResponse.json({ error: "Webhook token is not linked to a trader" }, { status: 401 });
  }

  const key = idempotencyKey({ ...payload, traderId });
  const { prisma } = await import("@/lib/db/client");

  const existing = await prisma.signal.findUnique({
    where: { idempotencyKey: key },
    select: { id: true, status: true },
  });
  if (existing) {
    return NextResponse.json({
      received: true,
      accepted: true,
      duplicate: true,
      signalId: existing.id,
      status: existing.status,
    });
  }

  if (payload.score < minimumAcceptedScore) {
    await prisma.webhookLog.create({
      data: {
        idempotencyKey: key,
        ticker: payload.ticker,
        signalType: payload.signal,
        entry: payload.entry,
        score: payload.score,
        accepted: false,
        rejectedReason: "score_below_threshold",
      },
    }).catch(() => null);

    return NextResponse.json({ accepted: false, reason: "score_below_threshold" }, { status: 202 });
  }

  const signalId = await generateSignalIdSafe(payload.ticker);
  const trader = await prisma.user.findUnique({
    where: { id: traderId },
    select: { accountSize: true, defaultRiskPct: true },
  });
  const contracts = generateSmartStrikes({
    signalId,
    ticker: payload.ticker,
    signalType: payload.signal,
    entryPrice: payload.entry,
    score: payload.score,
    regime: payload.regime as any,
    accountSize: trader?.accountSize ?? 25_000,
    riskPct: trader?.defaultRiskPct ?? 1.0,
  });

  const created = await prisma.$transaction(async tx => {
    const signal = await tx.signal.create({
      data: {
        id: signalId,
        traderId,
        ticker: payload.ticker,
        signalType: payload.signal,
        score: payload.score,
        grade: toPrismaGrade(payload.score, payload.grade) as any,
        quality: toPrismaQuality(payload.score, payload.quality) as any,
        regime: payload.regime as any,
        pattern: payload.pattern,
        mtfScore: payload.mtfScore,
        volumeMultiplier: payload.volumeMultiplier,
        entry: payload.entry,
        stopLoss: payload.sl,
        tp1: payload.tp1,
        tp2: payload.tp2,
        tp3: payload.tp3 ?? payload.tp2,
        status: "OPEN",
        statusUpdatedAt: new Date(),
        technicalScore: payload.score,
        source: "PINE_SCRIPT_V2",
        webhookPayload: payload as any,
        idempotencyKey: key,
        contractRecommendations: {
          create: contracts.map(contract => ({
            profile: contract.profile as any,
            strike: contract.strike,
            expiration: contract.expiration,
            dte: contract.dte,
            delta: contract.delta,
            premium: contract.premium,
            riskAmount: contract.riskAmount,
            contracts: contract.contracts,
            breakEven: contract.breakEven,
            expectedMove: contract.expectedMove,
            probabilityProfit: contract.probabilityProfit,
          })),
        },
        events: {
          create: [
            {
              eventType: "SIGNAL_CREATED",
              toStatus: "OPEN",
              metadata: { receivedAt: new Date().toISOString(), sourceIp: ip } as any,
            },
            { eventType: "CONTRACTS_GENERATED", metadata: { count: contracts.length } as any },
          ],
        },
        notifications: {
          create: {
            traderId,
            channel: "IN_APP",
            status: "QUEUED",
          },
        },
      },
      select: { id: true, ticker: true, signalType: true, score: true, grade: true, quality: true },
    });

    await tx.webhookLog.create({
      data: {
        idempotencyKey: key,
        ticker: payload.ticker,
        signalType: payload.signal,
        entry: payload.entry,
        score: payload.score,
        accepted: true,
        signalId,
      },
    });

    return signal;
  });

  import("@/lib/jobs/alignment-job")
    .then(({ computeInitialAlignment }) => computeInitialAlignment(signalId, trader?.defaultRiskPct ?? 1.0))
    .catch(error => console.error("[TradingViewWebhook] Initial alignment failed:", error));

  return NextResponse.json({
    received: true,
    signalId: created.id,
    accepted: true,
    signal: created,
    contractsGenerated: contracts.length,
  }, { status: 201 });
}
