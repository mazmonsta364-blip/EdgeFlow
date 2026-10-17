import { NextRequest } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { subscribeSignalFeed } from "@/lib/signals/feed-publisher";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STREAM_TIMEOUT_MS = 5 * 60 * 1000;
const PING_INTERVAL_MS = 30_000;
const POLL_INTERVAL_MS = 10_000;
const STALE_SIGNAL_WARN_MS = 3 * 60 * 1000;
const STALE_SIGNAL_BLOCK_MS = 8 * 60 * 1000;

const connections = new Map<string, string>();

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const connectionId = crypto.randomUUID();
  connections.set(userId, connectionId);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let lastPollAt = new Date();

      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          close();
        }
      };

      const close = () => {
        if (closed) return;
        closed = true;
        unsubscribe();
        clearInterval(pingTimer);
        clearInterval(pollTimer);
        if (connections.get(userId) === connectionId) connections.delete(userId);
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      };

      const unsubscribe = subscribeSignalFeed((event, data) => {
        send(event, withStaleFlags(data));
      });

      const pingTimer = setInterval(() => {
        if (connections.get(userId) !== connectionId) {
          close();
          return;
        }
        send("ping", { ts: Date.now() });
      }, PING_INTERVAL_MS);

      const poll = async () => {
        if (closed) return;
        try {
          const since = lastPollAt;
          lastPollAt = new Date();
          const signals = await prisma.signal.findMany({
            where: {
              traderId: userId,
              createdAt: { gte: since },
              status: { not: "EXPIRED" },
            },
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
              id: true,
              ticker: true,
              signalType: true,
              score: true,
              alignmentScore: true,
              status: true,
              createdAt: true,
              signalStrategy: true,
            },
          });

          for (const signal of signals) {
            send("signal:new", toFeedSignal(signal));
          }
        } catch {
          // Keep the stream alive even if the DB hiccups.
        }
      };

      const pollTimer = setInterval(poll, POLL_INTERVAL_MS);

      try {
        const recentSignals = await prisma.signal.findMany({
          where: { traderId: userId, status: { in: ["OPEN", "PENDING", "EXECUTED"] } },
          orderBy: { score: "desc" },
          take: 10,
          select: {
            id: true,
            ticker: true,
            signalType: true,
            score: true,
            alignmentScore: true,
            status: true,
            createdAt: true,
            signalStrategy: true,
          },
        });

        send("feed:init", {
          signals: recentSignals.map(toFeedSignal),
          serverTime: Date.now(),
          mode: "polling",
        });
      } catch {
        send("feed:init", { signals: [], serverTime: Date.now(), mode: "polling" });
      }

      setTimeout(close, STREAM_TIMEOUT_MS);
      req.signal.addEventListener("abort", close);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function toFeedSignal(signal: {
  id: string;
  ticker: string;
  signalType: string;
  score: number;
  alignmentScore: number | null;
  status: string;
  createdAt: Date;
  signalStrategy: string | null;
}) {
  return withStaleFlags({
    signalId: signal.id,
    id: signal.id,
    ticker: signal.ticker,
    direction: signal.signalType,
    overallScore: signal.score,
    alignmentScore: signal.alignmentScore,
    status: signal.status,
    strategyType: signal.signalStrategy,
    createdAt: signal.createdAt.toISOString(),
  });
}

function withStaleFlags<T extends Record<string, unknown>>(data: T): T & {
  ageMs?: number;
  isStale?: boolean;
  isBlocked?: boolean;
} {
  const createdAt = typeof data.createdAt === "string" ? data.createdAt : null;
  if (!createdAt) return data;

  const ageMs = Date.now() - new Date(createdAt).getTime();
  return {
    ...data,
    ageMs,
    isStale: ageMs > STALE_SIGNAL_WARN_MS,
    isBlocked: ageMs > STALE_SIGNAL_BLOCK_MS,
  };
}
