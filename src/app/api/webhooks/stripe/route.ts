import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import Stripe from "stripe";
import { prisma } from "@/lib/db/client";
import { grantLabsLicense } from "@/lib/labs/licenses";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key);
}

function unixToDate(value?: number | null) {
  return new Date((value ?? Math.floor(Date.now() / 1000)) * 1000);
}

function getSubscriptionPeriod(subscription: unknown) {
  const sub = subscription as {
    current_period_start?: number;
    current_period_end?: number;
    items?: { data?: Array<{ current_period_start?: number; current_period_end?: number }> };
  };
  const firstItem = sub.items?.data?.[0];
  return {
    currentPeriodStart: unixToDate(sub.current_period_start ?? firstItem?.current_period_start),
    currentPeriodEnd: unixToDate(sub.current_period_end ?? firstItem?.current_period_end),
  };
}

function getMarketMoversCancelGraceEnd() {
  const hours = Number(process.env.MARKET_MOVERS_CANCEL_GRACE_HOURS ?? 24);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return new Date(Date.now() + hours * 3_600_000);
}

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const rawPayload = JSON.parse(body) as Record<string, unknown>;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig ?? "", process.env.STRIPE_WEBHOOK_SECRET ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const existing = await prisma.stripeWebhookEvent.findUnique({ where: { stripeEventId: event.id } });
  if (existing?.processingStatus === "PROCESSED") {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  await prisma.stripeWebhookEvent.upsert({
    where: { stripeEventId: event.id },
    update: { processingStatus: "PENDING", retryCount: { increment: 1 } },
    create: {
      stripeEventId: event.id,
      type: event.type,
      processingStatus: "PENDING",
      rawPayload: rawPayload as Prisma.InputJsonValue,
    },
  });

  try {
    await handleEvent(stripe, event);
    await prisma.stripeWebhookEvent.update({
      where: { stripeEventId: event.id },
      data: { processingStatus: "PROCESSED", processedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.stripeWebhookEvent.update({
      where: { stripeEventId: event.id },
      data: { processingStatus: "FAILED", failedAt: new Date(), failureReason: message },
    });
    console.error("[stripe webhook] failed", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function handleEvent(stripe: Stripe, event: Stripe.Event) {
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    if (!userId) throw new Error("No userId in checkout session metadata");

    if (session.metadata?.purchaseType === "labs") {
      const productSlug = session.metadata.productSlug;
      if (!productSlug) throw new Error("No productSlug in Labs checkout session metadata");
      const labsProduct = await prisma.labsProduct.findUnique({ where: { slug: productSlug } });
      if (!labsProduct) throw new Error(`LabsProduct not found: ${productSlug}`);

      let stripeSubId: string | null = null;
      let expiresAt: Date | null = null;
      if (session.subscription) {
        const subscription = await stripe.subscriptions.retrieve(String(session.subscription), {
          expand: ["items.data.price"],
        });
        const subscriptionLike = subscription as unknown as { id: string };
        const period = getSubscriptionPeriod(subscription);
        stripeSubId = subscriptionLike.id;
        expiresAt = period.currentPeriodEnd;
      }

      await grantLabsLicense({
        userId,
        productId: labsProduct.id,
        source: "PURCHASE",
        stripeSubId,
        expiresAt: session.mode === "subscription" ? expiresAt : null,
      });
      if (session.customer) {
        await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: String(session.customer) } });
      }
      return;
    }

    if (session.mode !== "subscription" || !session.subscription) return;

    const subscription = await stripe.subscriptions.retrieve(String(session.subscription), {
      expand: ["items.data.price"],
    });
    const subscriptionLike = subscription as unknown as {
      id: string;
      status: string;
      cancel_at_period_end?: boolean;
      customer?: string;
    };
    const period = getSubscriptionPeriod(subscription);
    const product = await prisma.addOnProduct.findUnique({ where: { slug: "market-movers" } });
    if (!product) throw new Error("AddOnProduct not found");

    await prisma.$transaction([
      prisma.userAddOnSubscription.upsert({
        where: { stripeSubscriptionId: subscriptionLike.id },
        update: {
          status: subscriptionLike.status,
          currentPeriodStart: period.currentPeriodStart,
          currentPeriodEnd: period.currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(subscriptionLike.cancel_at_period_end),
        },
        create: {
          userId,
          productId: product.id,
          stripeSubscriptionId: subscriptionLike.id,
          stripeCustomerId: String(subscriptionLike.customer ?? session.customer),
          status: subscriptionLike.status,
          currentPeriodStart: period.currentPeriodStart,
          currentPeriodEnd: period.currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(subscriptionLike.cancel_at_period_end),
        },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: String(subscriptionLike.customer ?? session.customer) },
      }),
    ]);
    return;
  }

  if (event.type === "customer.subscription.updated") {
    const sub = event.data.object as unknown as {
      id: string;
      status: string;
      current_period_start?: number;
      current_period_end?: number;
      cancel_at_period_end?: boolean;
      items?: { data?: Array<{ current_period_start?: number; current_period_end?: number }> };
    };
    const period = getSubscriptionPeriod(sub);
    await prisma.userAddOnSubscription.update({
      where: { stripeSubscriptionId: sub.id },
      data: {
        status: sub.status,
        currentPeriodStart: period.currentPeriodStart,
        currentPeriodEnd: period.currentPeriodEnd,
        cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
        gracePeriodEnd: null,
      },
    });
    return;
  }

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    await prisma.userAddOnSubscription.update({
      where: { stripeSubscriptionId: sub.id },
      data: {
        status: "canceled",
        cancelAtPeriodEnd: false,
        gracePeriodEnd: getMarketMoversCancelGraceEnd(),
      },
    });
    return;
  }

  if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    await prisma.userAddOnSubscription.updateMany({
      where: { stripeSubscriptionId: String((invoice as unknown as { subscription?: string }).subscription ?? "") },
      data: { status: "past_due" },
    });
  }
}
