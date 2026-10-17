import { NextRequest, NextResponse } from "next/server";
import { runSignalEngine } from "@/lib/market-movers/signals/engine";
import { ingestDisclosures } from "@/lib/market-movers/disclosure-ingest";

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const disclosures = await ingestDisclosures();
  const result = await runSignalEngine();
  return NextResponse.json({ ok: true, ...result, disclosures });
}

export { GET as POST };
