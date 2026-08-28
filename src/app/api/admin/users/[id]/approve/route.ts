import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import type { UserTier } from "@/lib/beta/entitlements";

const ApproveSchema = z.object({
  action: z.enum(["approve_beta", "approve_live", "revoke", "set_tier"]),
  tier: z.enum(["FREE", "BETA", "PRO", "ELITE", "ADMIN"]).optional(),
  notes: z.string().max(1000).optional(),
  sandboxOnly: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { prisma } = await import("@/lib/db/client");
  const adminId = await getAuthenticatedUserId(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { tier: true },
  });

  if (!admin || (admin.tier as UserTier) !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id: targetUserId } = await params;
  const parsed = ApproveSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });

  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let updateData: Record<string, unknown> = {};
  let message = "";

  switch (body.action) {
    case "approve_beta":
      updateData = { tier: "BETA", betaStartedAt: new Date(), sandboxOnly: true };
      message = "User promoted to BETA tier - sandbox only";
      await prisma.betaApplication.updateMany({
        where: { traderId: targetUserId, status: "PENDING" },
        data: {
          status: "APPROVED",
          reviewedAt: new Date(),
          reviewedBy: adminId,
          reviewNotes: body.notes,
        },
      });
      break;

    case "approve_live":
      if ((targetUser.tier as UserTier) !== "BETA") {
        return NextResponse.json(
          { error: "User must be in BETA tier before approving for live capital" },
          { status: 422 }
        );
      }

      updateData = {
        liveApproved: true,
        liveApprovedAt: new Date(),
        liveApprovedBy: adminId,
        sandboxOnly: false,
      };
      message = "Live capital access approved";
      break;

    case "revoke":
      updateData = {
        tier: "FREE",
        liveApproved: false,
        sandboxOnly: true,
      };
      message = "Access revoked - returned to FREE tier";
      await prisma.betaApplication.updateMany({
        where: { traderId: targetUserId },
        data: {
          status: "REVOKED",
          reviewedBy: adminId,
          reviewNotes: body.notes,
        },
      });
      break;

    case "set_tier":
      if (!body.tier) {
        return NextResponse.json({ error: "tier is required for set_tier action" }, { status: 400 });
      }

      updateData = {
        tier: body.tier,
        sandboxOnly: body.sandboxOnly ?? body.tier === "BETA",
      };
      message = `Tier set to ${body.tier}`;
      break;
  }

  await prisma.user.update({
    where: { id: targetUserId },
    data: updateData,
  });

  console.info(`[Admin] ${adminId} performed "${body.action}" on user ${targetUserId}: ${message}`);

  return NextResponse.json({
    success: true,
    userId: targetUserId,
    action: body.action,
    message,
    notes: body.notes,
    performedBy: adminId,
    performedAt: new Date().toISOString(),
  });
}

export const ADMIN_APPROVE = PATCH;
