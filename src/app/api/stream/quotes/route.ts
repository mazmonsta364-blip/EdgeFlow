import { NextRequest } from "next/server";
import { liveQuoteStore, type LiveQuote } from "@/lib/streaming/live-quote-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serializeQuote(quote: LiveQuote) {
  return {
    ...quote,
    lastUpdatedAt: quote.lastUpdatedAt.toISOString(),
  };
}

export async function GET(req: NextRequest) {
  const symbolsParam = req.nextUrl.searchParams.get("symbols") ?? "";
  const requestedSymbols = symbolsParam
    .split(",")
    .map((symbol) => symbol.trim())
    .filter(Boolean);

  if (!requestedSymbols.length) {
    return new Response(
      JSON.stringify({ error: "symbols query param required. Example: ?symbols=SPY,QQQ" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const { getOrStartPrimaryStreamService } = await import("@/lib/streaming/broker-stream-service");
  await getOrStartPrimaryStreamService().then((service) => {
    if (service) service.subscribeQuotes(requestedSymbols);
  }).catch((err) => {
    console.warn("[StreamQuotes] Could not auto-start stream service:", err);
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (symbol: string, quote: LiveQuote) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ symbol, quote: serializeQuote(quote) })}\n\n`)
        );
      };

      requestedSymbols.forEach((symbol) => {
        const quote = liveQuoteStore.get(symbol);
        if (quote) send(symbol, quote);
      });

      const listener = (symbol: string, quote: LiveQuote) => {
        if (requestedSymbols.length > 0 && !requestedSymbols.includes(symbol)) {
          return;
        }

        try {
          send(symbol, quote);
        } catch {
          liveQuoteStore.removeListener(listener);
        }
      };

      liveQuoteStore.addListener(listener);

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
          liveQuoteStore.removeListener(listener);
        }
      }, 15_000);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        liveQuoteStore.removeListener(listener);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
