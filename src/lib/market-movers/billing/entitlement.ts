import { prisma } from "@/lib/db/client";

export async function checkEntitlement(userId: string, productSlug: string): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" && process.env.FF_MM_BYPASS_ENTITLEMENT === "true") {
    return true;
  }

  const now = new Date();
  const sub = await prisma.userAddOnSubscription.findFirst({
    where: {
      userId,
      product: { slug: productSlug },
      OR: [
        { status: "active", currentPeriodEnd: { gt: now } },
        { status: "trialing", currentPeriodEnd: { gt: now } },
        { status: "canceled", gracePeriodEnd: { gt: now } },
      ],
    },
    select: { id: true },
  });

  return sub !== null;
}
