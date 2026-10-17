require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { setDefaultResultOrder } = require("node:dns");

setDefaultResultOrder("ipv4first");

function normalizeDatabaseUrl(rawUrl) {
  if (!rawUrl) throw new Error("DATABASE_URL is required.");
  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode) && !url.searchParams.has("uselibpqcompat")) {
    url.searchParams.set("uselibpqcompat", "true");
  }
  return url.toString();
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeDatabaseUrl(process.env.DATABASE_URL) }),
});

async function main() {
  console.log("Seeding Market Movers...\n");

  await prisma.addOnProduct.upsert({
    where: { slug: "market-movers" },
    update: {
      name: "Market Movers Intelligence",
      isActive: true,
      stripePriceId: process.env.STRIPE_MM_PRICE_ID ?? "",
      stripePriceIdTest: process.env.STRIPE_MM_PRICE_ID_TEST ?? "",
    },
    create: {
      slug: "market-movers",
      name: "Market Movers Intelligence",
      description: "Smart money tracking: Congress trades, insider activity, unusual options flow, dark pool prints, and sector rotation signals.",
      stripePriceId: process.env.STRIPE_MM_PRICE_ID ?? "",
      stripePriceIdTest: process.env.STRIPE_MM_PRICE_ID_TEST ?? "",
      priceMonthly: 2900,
      isActive: true,
      features: [
        "Real-time unusual options flow alerts",
        "Congress and Senate trade tracking",
        "CEO insider activity",
        "Dark pool print analysis",
        "Sector rotation signals",
        "AI Coach signal explanations",
        "Custom watchlist and alerts",
      ],
    },
  });

  console.log("Market Movers seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
