import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";

const ConnectSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
  accountNumber: z.string().max(20).optional(),
  isPrimary: z.boolean().default(true),
});

function tastyBaseUrl() {
  return process.env.TASTYTRADE_USE_SANDBOX === "true"
    ? process.env.TASTYTRADE_SANDBOX_URL ?? "https://api.cert.tastyworks.com"
    : process.env.TASTYTRADE_BASE_URL ?? "https://api.tastyworks.com";
}

async function fetchTastyAccountProfile(sessionToken: string) {
  let accountNumber: string | undefined;
  let accountName: string | null = null;
  let brokerUserId: string | null = null;
  let brokerEmail: string | null = null;
  const baseUrl = tastyBaseUrl();

  const accountsRes = await fetch(`${baseUrl}/customers/me/accounts`, {
    headers: {
      Authorization: sessionToken,
      Accept: "application/json",
    },
  });

  if (accountsRes.ok) {
    const accountsData = await accountsRes.json();
    const accounts = accountsData?.data?.items ?? [];
    const primary = accounts[0]?.account ?? accounts[0]?.["account"];
    accountNumber = primary?.["account-number"] ?? primary?.accountNumber;
    accountName = primary?.nickname ?? null;
  }

  const profileRes = await fetch(`${baseUrl}/customers/me`, {
    headers: {
      Authorization: sessionToken,
      Accept: "application/json",
    },
  });

  if (profileRes.ok) {
    const profileData = await profileRes.json();
    const customer = profileData?.data ?? {};
    brokerUserId = customer.id ?? null;
    brokerEmail = customer.email ?? null;
  }

  return { accountNumber, accountName, brokerUserId, brokerEmail };
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = ConnectSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { username, password, accountNumber: requestedAccountNumber, isPrimary } = parsed.data;
  const { prisma } = await import("@/lib/db/client");
  const { establishSession, destroySession, getAccountBalances } = await import("@/lib/brokers/tastytrade");

  let session;
  try {
    session = await establishSession(username, password);
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "Authentication failed",
        message: error.message,
        hint: "Check your Tastytrade username and password. Sandbox credentials must be used when TASTYTRADE_USE_SANDBOX=true.",
      },
      { status: 401 }
    );
  }

  let profile = {
    accountNumber: requestedAccountNumber,
    accountName: null as string | null,
    brokerUserId: null as string | null,
    brokerEmail: null as string | null,
  };

  try {
    const fetched = await fetchTastyAccountProfile(session.sessionToken);
    profile = {
      accountNumber: requestedAccountNumber ?? fetched.accountNumber,
      accountName: fetched.accountName,
      brokerUserId: fetched.brokerUserId,
      brokerEmail: fetched.brokerEmail,
    };
  } catch (error) {
    console.warn("[BrokerConnect] Account profile fetch failed:", error);
  }

  if (!profile.accountNumber) {
    await destroySession(session.sessionToken).catch(() => undefined);
    return NextResponse.json(
      { error: "Could not determine Tastytrade account number. Please provide it explicitly." },
      { status: 422 }
    );
  }

  const brokerAccount = await prisma.brokerAccount.upsert({
    where: {
      traderId_brokerAccountNumber: {
        traderId: userId,
        brokerAccountNumber: profile.accountNumber,
      },
    },
    create: {
      traderId: userId,
      broker: "TASTYTRADE",
      status: "CONNECTED",
      brokerAccountNumber: profile.accountNumber,
      brokerAccountName: profile.accountName,
      brokerUserId: profile.brokerUserId,
      brokerEmail: profile.brokerEmail,
      isPrimary,
      lastConnectedAt: new Date(),
    },
    update: {
      status: "CONNECTED",
      brokerAccountName: profile.accountName ?? undefined,
      brokerUserId: profile.brokerUserId ?? undefined,
      brokerEmail: profile.brokerEmail ?? undefined,
      isPrimary,
      lastConnectedAt: new Date(),
      lastErrorAt: null,
      lastErrorMsg: null,
    },
  });

  await prisma.brokerCredential.upsert({
    where: { brokerAccountId: brokerAccount.id },
    create: {
      brokerAccountId: brokerAccount.id,
      encryptedSessionToken: encrypt(session.sessionToken),
      encryptedRememberToken: encrypt(session.rememberToken),
      sessionTokenExpiresAt: session.sessionExpiresAt,
      rememberTokenExpiresAt: session.rememberExpiresAt,
    },
    update: {
      encryptedSessionToken: encrypt(session.sessionToken),
      encryptedRememberToken: encrypt(session.rememberToken),
      sessionTokenExpiresAt: session.sessionExpiresAt,
      rememberTokenExpiresAt: session.rememberExpiresAt,
    },
  });

  try {
    const balances = await getAccountBalances(brokerAccount.id, profile.accountNumber);
    await prisma.brokerAccountSnapshot.create({
      data: {
        brokerAccountId: brokerAccount.id,
        traderId: userId,
        netLiquidatingValue: balances.netLiquidatingValue,
        totalCash: balances.cashBalance,
        derivativeBuyingPower: balances.derivativeBuyingPower,
        cashBuyingPower: balances.cashBuyingPower,
        dayTradingBuyingPower: balances.dayTradingBuyingPower,
        maintenanceExcess: balances.maintenanceExcess,
        realizedDayGain: balances.realizedDayGain,
        unrealizedDayGain: balances.unrealizedDayGain,
        netDelta: balances.netDelta,
      },
    });
  } catch (error) {
    console.warn("[BrokerConnect] Initial snapshot failed:", error);
  }

  return NextResponse.json({
    connected: true,
    brokerAccountId: brokerAccount.id,
    broker: "TASTYTRADE",
    accountNumber: profile.accountNumber,
    accountName: profile.accountName,
    email: profile.brokerEmail,
    environment: process.env.TASTYTRADE_USE_SANDBOX === "true" ? "sandbox" : "live",
    sessionExpiresAt: session.sessionExpiresAt,
    rememberTokenExpiresAt: session.rememberExpiresAt,
    message: "Tastytrade account connected. Credentials encrypted and stored.",
  }, { status: 201 });
}
