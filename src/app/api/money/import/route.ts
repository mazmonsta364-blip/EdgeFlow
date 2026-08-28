import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { inferMapping, parseCsv } from "@/lib/money/csv-import";

const MAX_BYTES = 5 * 1024 * 1024;

export const maxDuration = 120;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  const accountId = form.get("accountId");
  const mappingRaw = form.get("mapping");
  const dryRun = form.get("dryRun") === "true";
  const disableAi = form.get("disableAi") === "true";

  if (!(file instanceof File) || typeof accountId !== "string") {
    return NextResponse.json({ error: "Choose a file and an account to import into." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "That file is over 5 MB. Split it by date range and import again." }, { status: 413 });
  }

  const csvText = await file.text();
  if (typeof mappingRaw !== "string") {
    const { headers } = parseCsv(csvText);
    if (!headers.length) return NextResponse.json({ error: "That file has no readable header row." }, { status: 400 });
    return NextResponse.json({ stage: "mapping", headers, suggested: inferMapping(headers) });
  }

  let mapping;
  try {
    mapping = JSON.parse(mappingRaw);
  } catch {
    return NextResponse.json({ error: "Column mapping is malformed." }, { status: 400 });
  }

  try {
    const { ingestCsv } = await import("@/lib/money/ingest");
    const result = await ingestCsv({
      userId,
      accountId,
      csvText,
      mapping,
      filename: file.name,
      dryRun,
      disableAi,
    });
    return NextResponse.json({ stage: dryRun ? "preview" : "committed", ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
