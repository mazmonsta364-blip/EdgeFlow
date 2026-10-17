import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key);
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const stripe = getStripe();
  const body = await req.json().catch(() => ({}));
  const returnUrl = String(body.returnUrl ?? `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/market-movers`);

  const product = await prisma.addOnProduct.findUnique({ where: { slug: "market-movers" } });
  if (!product) return NextResponse.json({ error: "Product not found. Run the Market Movers seed." }, { status: 404 });

  const priceId = process.env.NODE_ENV === "production"
    ? product.stripePriceId
    : (product.stripePriceIdTest || product.stripePriceId);
  if (!priceId) return NextResponse.json({ error: "Stripe price id is not configured" }, { status: 500 });

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true, email: true },
  });
  if (!dbUser) return NextResponse.json({ error: "User profile not found. Sign in again." }, { status: 401 });

  let customerId = dbUser.stripeCustomerId;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: dbUser.email ?? undefined,
      metadata: { userId },
    });
    customerId = customer.id;
    await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customerId } });
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
    customer_update: { address: "auto" },
    success_url: `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}${userId === "local-dev-user" ? "local_dev=1&" : ""}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: returnUrl,
    metadata: { userId, productSlug: "market-movers" },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
