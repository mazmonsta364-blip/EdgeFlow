import { createServerClient } from "@supabase/ssr";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { env, hasSupabaseServerEnv } from "@/lib/env";

const LOCAL_DEV_USER_ID = "local-dev-user";

function getBearerToken(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const payload = token.split(".")[1];
  if (!payload) return null;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - normalized.length % 4) % 4), "=");
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function devUserFromBearerToken(token: string): SupabaseUser | null {
  if (process.env.NODE_ENV === "production") return null;

  const claims = decodeJwtPayload(token);
  const id = typeof claims?.sub === "string" ? claims.sub : null;
  if (!id) return null;

  return {
    id,
    aud: typeof claims?.aud === "string" ? claims.aud : "authenticated",
    role: typeof claims?.role === "string" ? claims.role : "authenticated",
    email: typeof claims?.email === "string" ? claims.email : undefined,
    email_confirmed_at: typeof claims?.email === "string" ? new Date().toISOString() : undefined,
    phone: "",
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: typeof claims?.app_metadata === "object" && claims.app_metadata !== null
      ? claims.app_metadata as Record<string, unknown>
      : {},
    user_metadata: typeof claims?.user_metadata === "object" && claims.user_metadata !== null
      ? claims.user_metadata as Record<string, unknown>
      : {},
    identities: [],
    created_at: typeof claims?.iat === "number" ? new Date(claims.iat * 1000).toISOString() : new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_anonymous: false,
  } as SupabaseUser;
}

async function getOrCreateLocalDevUserId(): Promise<string | null> {
  if (process.env.NODE_ENV === "production") return null;

  try {
    const { prisma } = await import("@/lib/db/client");
    const localUser = await prisma.user.upsert({
      where: { id: LOCAL_DEV_USER_ID },
      create: {
        id: LOCAL_DEV_USER_ID,
        email: "local-dev@edgeflow.test",
        name: "Local Dev User",
        tier: "BETA",
        sandboxOnly: true,
        liveApproved: false,
        betaStartedAt: new Date(),
        profile: { create: { role: "MEMBER" } },
        riskConfig: { create: {} },
      },
      update: {},
      select: { id: true },
    });

    return localUser.id;
  } catch (error) {
    console.error("[auth] Local dev user fallback failed", error);
    return null;
  }
}

function createRequestSupabaseClient(req: NextRequest) {
  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll() {
          // Route handlers authenticate here; response cookie writes happen in auth routes/client flows.
        },
      },
    }
  );
}

export async function getAuthenticatedUser(req: NextRequest): Promise<SupabaseUser | null> {
  if (!hasSupabaseServerEnv()) {
    return null;
  }

  const bearerToken = getBearerToken(req);
  const supabase = createRequestSupabaseClient(req);
  try {
    const result = bearerToken
      ? await supabase.auth.getUser(bearerToken)
      : await supabase.auth.getUser();

    return result.data.user ?? null;
  } catch (error) {
    if (bearerToken) {
      const devUser = devUserFromBearerToken(bearerToken);
      if (devUser) return devUser;
    }

    console.error("[auth] Supabase user lookup failed", error);
    return null;
  }
}

export async function getAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const user = await getAuthenticatedUser(req);
  return user?.id ?? await getOrCreateLocalDevUserId();
}

export async function getServerAuthenticatedUser(): Promise<SupabaseUser | null> {
  if (!hasSupabaseServerEnv()) return null;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server components can read auth cookies but cannot always write refresh cookies.
          }
        },
      },
    },
  );

  try {
    const result = await supabase.auth.getUser();
    return result.data.user ?? null;
  } catch (error) {
    console.error("[auth] Server Supabase user lookup failed", error);
    return null;
  }
}

export async function requireAuthenticatedUserId(req: NextRequest): Promise<string> {
  const userId = await getAuthenticatedUserId(req);

  if (!userId) {
    throw new Error("Unauthorized");
  }

  return userId;
}
