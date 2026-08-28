import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { requireAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

function hashState(state: string) {
  return createHash("sha256").update(state).digest("hex");
}

export async function GET(req: NextRequest) {
  if (!env.DISCORD_CLIENT_ID) {
    return NextResponse.json({ error: "DISCORD_CLIENT_ID is not configured" }, { status: 500 });
  }

  let userId: string;
  try {
    userId = await requireAuthenticatedUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const state = randomBytes(32).toString("base64url");
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("returnTo") ?? "/settings";
  const redirectUri = env.DISCORD_OAUTH_REDIRECT_URI ?? `${env.NEXT_PUBLIC_APP_URL}/api/discord/callback`;

  await prisma.discordConnectState.create({
    data: {
      userId,
      stateHash: hashState(state),
      returnTo,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  const discordUrl = new URL("https://discord.com/oauth2/authorize");
  discordUrl.searchParams.set("client_id", env.DISCORD_CLIENT_ID);
  discordUrl.searchParams.set("redirect_uri", redirectUri);
  discordUrl.searchParams.set("response_type", "code");
  discordUrl.searchParams.set("scope", "identify");
  discordUrl.searchParams.set("state", state);

  return NextResponse.redirect(discordUrl);
}
