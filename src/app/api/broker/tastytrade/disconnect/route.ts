import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { safeDecrypt } from "@/lib/crypto";

const DisconnectSchema = z.object({
  brokerAccountId: z.string().uuid(),
});

export async function DELETE(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = DisconnectSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const account = await prisma.brokerAccount.findUnique({
    where: { id: parsed.data.brokerAccountId },
    include: { credential: true },
  });

  if (!account || account.traderId !== userId) {
    return NextResponse.json({ error: "Broker account not found" }, { status: 404 });
  }

  if (account.credential?.encryptedSessionToken) {
    const token = safeDecrypt(account.credential.encryptedSessionToken);
    if (token) {
      const { destroySession } = await import("@/lib/brokers/tastytrade");
      await destroySession(token).catch(() => undefined);
    }
  }

  await prisma.$transaction([
    prisma.brokerCredential.deleteMany({
      where: { brokerAccountId: parsed.data.brokerAccountId },
    }),
    prisma.brokerAccount.update({
      where: { id: parsed.data.brokerAccountId },
      data: { status: "DISCONNECTED" },
    }),
  ]);

  return NextResponse.json({
    disconnected: true,
    brokerAccountId: parsed.data.brokerAccountId,
    message: "Tastytrade account disconnected. Session invalidated and credentials removed.",
  });
}
