import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { RULE_TEMPLATES, type TradingStyleKey } from "@/lib/mental-edge/rules/rule-templates";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const rules = await prisma.traderRule.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ rules, templates: RULE_TEMPLATES });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const style = (body.tradingStyle ?? "MIXED") as TradingStyleKey;
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const rules = await prisma.$transaction(async tx => {
    await tx.traderRule.deleteMany({ where: { profileId: profile.id, source: "TEMPLATE" } });
    await tx.traderRule.createMany({
      data: RULE_TEMPLATES[style].map(rule => ({
        profileId: profile.id,
        category: rule.category,
        ruleType: rule.ruleType,
        displayName: rule.displayName,
        value: rule.value as any,
        unit: rule.unit,
        severity: rule.severity,
        source: "TEMPLATE" as const,
      })),
    });
    await tx.mentalEdgeProfile.update({ where: { id: profile.id }, data: { tradingStyle: style, onboardingCompleted: true } });
    return tx.traderRule.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } });
  });
  return NextResponse.json({ rules });
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const current = await prisma.traderRule.findFirst({ where: { id: body.id, profileId: profile.id } });
  if (!current) return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  const updated = await prisma.$transaction(async tx => {
    await tx.ruleRevision.create({
      data: { ruleId: current.id, profileId: profile.id, previousValue: current.value as any, newValue: (body.value ?? current.value) as any, reason: body.reason },
    });
    return tx.traderRule.update({
      where: { id: current.id },
      data: {
        displayName: body.displayName,
        value: body.value,
        active: body.active,
        severity: body.severity,
      },
    });
  });
  return NextResponse.json({ rule: updated });
}

export async function DELETE(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  await prisma.traderRule.updateMany({ where: { id, profileId: profile.id }, data: { active: false, deactivatedAt: new Date() } });
  return NextResponse.json({ deleted: true });
}
