import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body?.categoryId || typeof body.categoryId !== "string") {
    return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
  }

  try {
    const { applyCategoryOverride } = await import("@/lib/money/ingest");
    const result = await applyCategoryOverride(userId, id, body.categoryId);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }
}
