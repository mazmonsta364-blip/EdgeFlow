import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

const RiskSettingsSchema = z.object({
  maxDailyLossUsd: z.coerce.number().min(0).max(100_000).optional(),
  maxOpenPositions: z.coerce.number().int().min(1).max(100).optional(),
  minBuyingPower: z.coerce.number().min(0).optional(),
  blockDuplicates: z.boolean().optional(),
  defaultRiskPct: z.coerce.number().min(0.01).max(10).optional(),
  maxRiskPct: z.coerce.number().min(0.01).max(10).optional(),
  requireLiveConfirm: z.boolean().optional(),
  confirmAboveUsd: z.coerce.number().min(0).optional(),
  alertOnFill: z.boolean().optional(),
  alertOnDailyLoss: z.coerce.number().min(0).max(1).optional(),
});

function envDefaults() {
  return {
    maxDailyLossUsd: Number(process.env.RISK_MAX_DAILY_LOSS_USD ?? 500),
    maxOpenPositions: Number(process.env.RISK_MAX_OPEN_POSITIONS ?? 10),
    minBuyingPower: Number(process.env.RISK_MIN_BUYING_POWER_USD ?? 500),
    blockDuplicates: process.env.RISK_BLOCK_DUPLICATES !== "false",
    defaultRiskPct: 1.0,
    maxRiskPct: 2.0,
    requireLiveConfirm: true,
    confirmAboveUsd: 200,
    alertOnFill: true,
    alertOnDailyLoss: 0.5,
  };
}

function shapeConfig(config: ReturnType<typeof envDefaults>) {
  return {
    maxDailyLossUsd: config.maxDailyLossUsd,
    maxOpenPositions: config.maxOpenPositions,
    minBuyingPower: config.minBuyingPower,
    blockDuplicates: config.blockDuplicates,
    defaultRiskPct: config.defaultRiskPct,
    maxRiskPct: config.maxRiskPct,
    requireLiveConfirm: config.requireLiveConfirm,
    confirmAboveUsd: config.confirmAboveUsd,
    alertOnFill: config.alertOnFill,
    alertOnDailyLoss: config.alertOnDailyLoss,
  };
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const config = await prisma.traderRiskConfig.findUnique({
    where: { traderId: userId },
  });

  return NextResponse.json({
    source: config ? "database" : "defaults",
    config: shapeConfig({ ...envDefaults(), ...config }),
  });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = RiskSettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const defaults = envDefaults();
  const defaultRiskPct = body.defaultRiskPct ?? defaults.defaultRiskPct;
  const maxRiskPct = body.maxRiskPct ?? defaults.maxRiskPct;

  if (maxRiskPct < defaultRiskPct) {
    return NextResponse.json(
      { error: "maxRiskPct must be greater than or equal to defaultRiskPct" },
      { status: 400 }
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const config = await prisma.traderRiskConfig.upsert({
    where: { traderId: userId },
    create: { traderId: userId, ...body },
    update: body,
  });

  return NextResponse.json({
    updated: true,
    config: shapeConfig(config),
  });
}
