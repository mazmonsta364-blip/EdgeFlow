import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

const ApplicationSchema = z.object({
  tradingExperience: z.enum(["beginner", "intermediate", "experienced"]),
  intendedUseCase: z.string().min(20).max(1000),
  acknowledgedRisks: z.literal(true, {
    error: "You must acknowledge the risks to apply",
  }),
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = ApplicationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { betaApplication: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (["BETA", "PRO", "ELITE", "ADMIN"].includes(user.tier)) {
    return NextResponse.json({
      message: "You already have beta or higher access",
      tier: user.tier,
    });
  }

  if (user.betaApplication) {
    return NextResponse.json({
      message: "Application already submitted",
      status: user.betaApplication.status,
      createdAt: user.betaApplication.createdAt,
    }, { status: 409 });
  }

  const body = parsed.data;
  const application = await prisma.betaApplication.create({
    data: {
      traderId: userId,
      tradingExperience: body.tradingExperience,
      intendedUseCase: body.intendedUseCase,
      acknowledgedRisks: body.acknowledgedRisks,
      status: "PENDING",
    },
  });

  return NextResponse.json({
    applied: true,
    applicationId: application.id,
    status: "PENDING",
    message: "Beta application submitted. You will be notified when reviewed.",
  }, { status: 201 });
}
