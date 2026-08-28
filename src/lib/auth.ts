import { createServerClient } from "@supabase/ssr";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { env, hasSupabaseServerEnv } from "@/lib/env";

function getBearerToken(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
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
  const result = bearerToken
    ? await supabase.auth.getUser(bearerToken)
    : await supabase.auth.getUser();

  return result.data.user ?? null;
}

export async function getAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const user = await getAuthenticatedUser(req);
  return user?.id ?? null;
}

export async function requireAuthenticatedUserId(req: NextRequest): Promise<string> {
  const userId = await getAuthenticatedUserId(req);

  if (!userId) {
    throw new Error("Unauthorized");
  }

  return userId;
}
