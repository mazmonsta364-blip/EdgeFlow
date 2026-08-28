import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

const KillSwitchSchema = z.object({
  engaged: z.boolean(),
  reason: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = KillSwitchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const body = parsed.data;
  const killSwitch = await prisma.killSwitch.upsert({
    where: { id: "global" },
    create: {
      id: "global",
      engaged: body.engaged,
      engagedAt: body.engaged ? new Date() : null,
      engagedBy: userId,
      reason: body.reason ?? null,
    },
    update: {
      engaged: body.engaged,
      engagedAt: body.engaged ? new Date() : null,
      engagedBy: userId,
      reason: body.reason ?? null,
    },
  });

  await prisma.killSwitchEvent.create({
    data: {
      engaged: body.engaged,
      triggeredBy: userId,
      reason: body.reason ?? null,
      source: "admin_ui",
    },
  });

  return NextResponse.json({
    engaged: killSwitch.engaged,
    engagedAt: killSwitch.engagedAt,
    reason: killSwitch.reason,
    updatedBy: userId,
    message: body.engaged
      ? "Kill switch engaged. All BROKER_API execution is halted immediately."
      : "Kill switch disengaged. Execution will resume on next order attempt.",
  });
}
