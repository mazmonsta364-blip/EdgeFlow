import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { getTradeCheckAccess } from "@/lib/whop-discord/access";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ allowed: false, reason: "authentication_required" }, { status: 401 });
  }

  try {
    const access = await getTradeCheckAccess(user.id, { prisma });
    return NextResponse.json(access, {
      status: access.allowed ? 200 : 403,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[trade-check-access] Membership lookup failed", error);
    return NextResponse.json({ allowed: false, reason: "access_check_unavailable" }, { status: 503 });
  }
}
