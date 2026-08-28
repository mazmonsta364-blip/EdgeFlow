import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";
import { exchangeDiscordOAuthCode, fetchDiscordCurrentUser } from "@/lib/whop-discord/discord";
import { applyPendingMembershipRolesForUser } from "@/lib/whop-discord/bridge";

function hashState(state: string) {
  return createHash("sha256").update(state).digest("hex");
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const redirectUri = env.DISCORD_OAUTH_REDIRECT_URI ?? `${env.NEXT_PUBLIC_APP_URL}/api/discord/callback`;

  if (!code || !state) {
    return NextResponse.json({ error: "Missing Discord OAuth code or state" }, { status: 400 });
  }

  const savedState = await prisma.discordConnectState.findUnique({
    where: { stateHash: hashState(state) },
    include: { user: { select: { id: true, email: true } } },
  });

  if (!savedState || savedState.usedAt || savedState.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "Discord connect state is invalid or expired" }, { status: 400 });
  }

  const token = await exchangeDiscordOAuthCode(code, redirectUri);
  const discordUser = await fetchDiscordCurrentUser(token.access_token);

  await prisma.$transaction(async tx => {
    const identity = await tx.discordIdentity.upsert({
      where: { userId: savedState.userId },
      update: {
        discordUserId: discordUser.id,
        discordUsername: discordUser.global_name ?? discordUser.username,
        source: "oauth",
        verifiedAt: new Date(),
      },
      create: {
        userId: savedState.userId,
        discordUserId: discordUser.id,
        discordUsername: discordUser.global_name ?? discordUser.username,
        source: "oauth",
        verifiedAt: new Date(),
      },
    });

    await tx.whopMembership.updateMany({
      where: { whopUserEmail: savedState.user.email },
      data: { userId: savedState.userId, discordIdentityId: identity.id },
    });

    await tx.discordConnectState.update({
      where: { id: savedState.id },
      data: { usedAt: new Date() },
    });
  });

  await applyPendingMembershipRolesForUser(savedState.userId);

  return NextResponse.redirect(new URL(savedState.returnTo ?? "/settings", env.NEXT_PUBLIC_APP_URL));
}
