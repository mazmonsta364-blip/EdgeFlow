import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key);
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug, returnUrl } = await req.json().catch(() => ({}));
  if (typeof slug !== "string") return NextResponse.json({ error: "slug required" }, { status: 400 });

  const product = await prisma.labsProduct.findUnique({ where: { slug } });
  if (!product?.stripePriceId) {
    return NextResponse.json({ error: "Product not purchasable here" }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { email: true, stripeCustomerId: true },
  });

  const stripe = getStripe();
  let customerId = dbUser?.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: dbUser?.email ?? user.email ?? undefined,
      metadata: { userId: user.id },
    });
    customerId = customer.id;
    await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
  }

  const mode = product.pricingModel === "ONE_TIME" ? "payment" : "subscription";
  const base = String(returnUrl ?? `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/labs`);
  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode,
    line_items: [{ price: product.stripePriceId, quantity: 1 }],
    success_url: `${base}${base.includes("?") ? "&" : "?"}purchased=${slug}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: base,
    metadata: { userId: user.id, productSlug: slug, purchaseType: "labs" },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
