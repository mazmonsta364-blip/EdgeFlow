import { env } from "@/lib/env";

type DiscordApiResult = {
  ok: boolean;
  status: number;
  error?: string;
};

async function discordRequest(path: string, init: RequestInit): Promise<DiscordApiResult> {
  if (!env.DISCORD_BOT_TOKEN) {
    return { ok: false, status: 500, error: "DISCORD_BOT_TOKEN is not configured." };
  }

  const response = await fetch(`https://discord.com/api/v10${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (response.ok || response.status === 204) {
    return { ok: true, status: response.status };
  }

  const text = await response.text().catch(() => "");
  return {
    ok: false,
    status: response.status,
    error: text || response.statusText,
  };
}

export async function grantDiscordRole(discordUserId: string, roleId: string) {
  if (!env.DISCORD_GUILD_ID) {
    return { ok: false, status: 500, error: "DISCORD_GUILD_ID is not configured." };
  }
  return discordRequest(`/guilds/${env.DISCORD_GUILD_ID}/members/${discordUserId}/roles/${roleId}`, {
    method: "PUT",
  });
}

export async function revokeDiscordRole(discordUserId: string, roleId: string) {
  if (!env.DISCORD_GUILD_ID) {
    return { ok: false, status: 500, error: "DISCORD_GUILD_ID is not configured." };
  }
  return discordRequest(`/guilds/${env.DISCORD_GUILD_ID}/members/${discordUserId}/roles/${roleId}`, {
    method: "DELETE",
  });
}

export async function exchangeDiscordOAuthCode(code: string, redirectUri: string) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
    throw new Error("Discord OAuth client credentials are not configured.");
  }

  const response = await fetch("https://discord.com/api/v10/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!response.ok) {
    throw new Error(`Discord OAuth token exchange failed: ${response.status}`);
  }

  return response.json() as Promise<{ access_token: string; token_type: string }>;
}

export async function fetchDiscordCurrentUser(accessToken: string) {
  const response = await fetch("https://discord.com/api/v10/users/@me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Discord user lookup failed: ${response.status}`);
  }

  return response.json() as Promise<{ id: string; username?: string; global_name?: string }>;
}
