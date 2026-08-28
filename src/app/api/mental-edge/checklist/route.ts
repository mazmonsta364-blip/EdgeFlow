import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const checklists = await prisma.preTradeChecklist.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ checklists });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const checklist = await prisma.preTradeChecklist.create({
    data: { profileId: profile.id, name: body.name ?? "Mental Edge Checklist", items: (body.items ?? []) as any },
  });
  return NextResponse.json({ checklist }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const checklist = await prisma.preTradeChecklist.updateMany({
    where: { id: body.id, profileId: profile.id },
    data: { name: body.name, items: body.items as any, active: body.active },
  });
  return NextResponse.json({ checklist });
}
