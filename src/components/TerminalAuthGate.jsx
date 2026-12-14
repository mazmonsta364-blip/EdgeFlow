"use client";

import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Field, Panel, PrimaryButton, SecondaryButton, StatusPill } from "./edgeflow-ui";

const LOCAL_DEV_MODE_KEY = "edgeflow.localDevMode";

export default function TerminalAuthGate({ children }) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState(null);
  const [devMode, setDevMode] = useState(false);
  const [access, setAccess] = useState(null);
  const [accessLoading, setAccessLoading] = useState(false);
  const [message, setMessage] = useState("Checking session");
  const [loading, setLoading] = useState(true);

  async function syncUser() {
    const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
    const headers = data.session?.access_token
      ? { Authorization: `Bearer ${data.session.access_token}` }
      : {};
    const response = await fetch("/api/auth/sync-user", { method: "POST", headers });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data?.error ?? "Could not sync user profile");
    }
  }

  async function checkTradeCheckAccess(nextSession) {
    setAccessLoading(true);
    const headers = nextSession?.access_token
      ? { Authorization: `Bearer ${nextSession.access_token}` }
      : {};
    const response = await fetch("/api/access/trade-check", { headers, cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok && response.status !== 403) {
      throw new Error(payload?.error ?? "Could not verify Whop access");
    }
    setAccess(payload);
    setAccessLoading(false);
    return payload;
  }

  useEffect(() => {
    const localDevFromRedirect = process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("local_dev") === "1";
    if (localDevFromRedirect) {
      window.localStorage.setItem(LOCAL_DEV_MODE_KEY, "true");
      setAccess({ allowed: true, reason: "local_dev" });
      window.history.replaceState({}, "", window.location.pathname);
    }

    if (process.env.NODE_ENV !== "production" && window.localStorage.getItem(LOCAL_DEV_MODE_KEY) === "true") {
      setDevMode(true);
      setAccess({ allowed: true, reason: "local_dev" });
      setMessage("Using local development mode");
      setLoading(false);
      return;
    }

    if (!supabase) {
      setMessage("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env to sign in.");
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session) {
        try {
          await syncUser();
          const accessResult = await checkTradeCheckAccess(data.session);
          setMessage(accessResult.allowed ? "Signed in · Whop access verified" : "Whop membership required");
        } catch (error) {
          setAccess(null);
          setAccessLoading(false);
          setMessage(error.message ?? "Could not verify Whop access");
        }
      } else {
        setAccess(null);
        setMessage("Sign in to run the terminal");
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        try {
          await syncUser();
          const accessResult = await checkTradeCheckAccess(nextSession);
          setMessage(accessResult.allowed ? "Signed in · Whop access verified" : "Whop membership required");
        } catch (error) {
          setAccess(null);
          setAccessLoading(false);
          setMessage(error.message ?? "Could not verify Whop access");
        }
      } else {
        setAccess(null);
        setMessage("Signed out");
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  async function signIn() {
    if (!supabase) return;
    setLoading(true);
    setMessage("Signing in");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  }

  async function signUp() {
    if (!supabase) return;
    setLoading(true);
    setMessage("Creating account");
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }
    setMessage("Account created. Confirm email if Supabase requires it, then sign in.");
    setLoading(false);
  }

  async function signOut() {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    setAccess(null);
    setLoading(false);
  }

  if (devMode || (session && access?.allowed)) {
    return (
      <div>
        <div className="border-b border-slate-300 bg-white px-4 py-2">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <StatusPill value={devMode ? "local-dev" : "authenticated"} />
              <span className="text-slate-600">{devMode ? "Local development mode" : session.user.email}</span>
            </div>
            <SecondaryButton onClick={devMode ? () => {
              window.localStorage.removeItem(LOCAL_DEV_MODE_KEY);
              setDevMode(false);
            } : signOut} disabled={loading}>
              {devMode ? "Exit Local Mode" : "Sign Out"}
            </SecondaryButton>
          </div>
        </div>
        {children}
      </div>
    );
  }

  if (session && accessLoading) {
    return (
      <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-950">
        <div className="mx-auto max-w-md">
          <Panel title="Checking Whop access" eyebrow="Trade Check" action={<StatusPill value="checking" />}>
            <p className="text-sm text-slate-600">Your signed-in account is being checked against its current Whop membership.</p>
          </Panel>
        </div>
      </main>
    );
  }

  if (session && access && !access.allowed) {
    return (
      <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-950">
        <div className="mx-auto max-w-md">
          <Panel title="Whop membership required" eyebrow="Trade Check" action={<StatusPill value="access required" />}>
            <p className="text-sm text-slate-600">
              Trade Check is available to active Daily Intelligence Suite and Ultimate Bundle members. If you just purchased,
              wait for the Whop webhook or reconciliation job, then reload this page.
            </p>
            <p className="mt-3 text-xs text-slate-500">Expired, canceled, and past-due memberships outside their grace period are blocked.</p>
          </Panel>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-md">
        <Panel title="EdgeFlow Sign In" eyebrow="Vertical slice gate" action={<StatusPill value={loading ? "checking" : "required"} />}>
          <div className="grid gap-3">
            <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="you@example.com" />
            <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="Supabase password" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <PrimaryButton onClick={signIn} disabled={loading || !email || !password}>Sign In</PrimaryButton>
            <SecondaryButton onClick={signUp} disabled={loading || !email || !password}>Create Test User</SecondaryButton>
            {process.env.NODE_ENV !== "production" && (
              <SecondaryButton
                onClick={() => {
                  window.localStorage.setItem(LOCAL_DEV_MODE_KEY, "true");
                  setDevMode(true);
                  setMessage("Using local development mode");
                }}
                disabled={loading}
              >
                Continue Local Dev
              </SecondaryButton>
            )}
          </div>
          <p className="mt-4 text-sm text-slate-600">{message}</p>
        </Panel>
      </div>
    </main>
  );
}
