"use client";

import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Field, Panel, PrimaryButton, SecondaryButton, StatusPill } from "./edgeflow-ui";

export default function TerminalAuthGate({ children }) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState(null);
  const [message, setMessage] = useState("Checking session");
  const [loading, setLoading] = useState(true);

  async function syncUser() {
    const response = await fetch("/api/auth/sync-user", { method: "POST" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data?.error ?? "Could not sync user profile");
    }
  }

  useEffect(() => {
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
          setMessage("Signed in");
        } catch (error) {
          setMessage(error.message);
        }
      } else {
        setMessage("Sign in to run the terminal");
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        try {
          await syncUser();
          setMessage("Signed in");
        } catch (error) {
          setMessage(error.message);
        }
      } else {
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
    setLoading(false);
  }

  if (session) {
    return (
      <div>
        <div className="border-b border-slate-300 bg-white px-4 py-2">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <StatusPill value="authenticated" />
              <span className="text-slate-600">{session.user.email}</span>
            </div>
            <SecondaryButton onClick={signOut} disabled={loading}>Sign Out</SecondaryButton>
          </div>
        </div>
        {children}
      </div>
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
          </div>
          <p className="mt-4 text-sm text-slate-600">{message}</p>
        </Panel>
      </div>
    </main>
  );
}
