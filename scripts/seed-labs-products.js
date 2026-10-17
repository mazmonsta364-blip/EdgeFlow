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

const PRODUCTS = [
  {
    slug: "gex-intelligence-suite",
    name: "GEX Intelligence Suite",
    description: "Gamma Exposure analysis with 6 GEX profiles, flip zone identification, macro overlay, and configurable alerts.",
    category: "INDICATOR",
    tier: "LABS",
    pricingModel: "ONE_TIME",
    priceOnetime: 4900,
    priceMonthly: null,
    whopProductId: process.env.WHOP_GEX_PRODUCT_ID ?? "",
    stripePriceId: process.env.STRIPE_LABS_GEX_PRICE_ID ?? "",
    isActive: true,
    isFeatured: true,
    sortOrder: 1,
    platforms: ["tradingview"],
    features: [
      "6 GEX profiles",
      "Flip zone identification",
      "Macro overlay",
      "8 configurable TradingView alerts",
      "Pine Script source included",
    ],
    metadata: {},
  },
  {
    slug: "market-intelligence-engine",
    name: "Market Intelligence Engine",
    description: "Mag7 flow tracking, macro confluence scoring, and AI morning brief delivered before market open.",
    category: "SUITE",
    tier: "LABS",
    pricingModel: "MONTHLY",
    priceOnetime: null,
    priceMonthly: 2700,
    whopProductId: process.env.WHOP_MIE_PRODUCT_ID ?? "",
    stripePriceId: process.env.STRIPE_LABS_MIE_PRICE_ID ?? "",
    isActive: true,
    isFeatured: false,
    sortOrder: 2,
    platforms: ["web"],
    features: ["Mag7 institutional flow tracking", "Macro confluence scoring", "AI morning brief", "Sector rotation alerts"],
    metadata: {},
  },
  {
    slug: "daily-intelligence-suite",
    name: "Daily Intelligence Suite",
    description: "Key level finder, 21-day range predictor, and macro alert system covering eight market factors.",
    category: "SUITE",
    tier: "LABS",
    pricingModel: "MONTHLY",
    priceOnetime: null,
    priceMonthly: 2700,
    whopProductId: process.env.WHOP_DIS_PRODUCT_ID ?? "",
    stripePriceId: process.env.STRIPE_LABS_DIS_PRICE_ID ?? "",
    isActive: true,
    isFeatured: false,
    sortOrder: 3,
    platforms: ["web"],
    features: ["Key level finder", "21-day range predictor", "Macro alert system", "Daily setup sheet"],
    metadata: {},
  },
  {
    slug: "spx-0dte-scalper",
    name: "SPX 0-DTE Scalper Bot",
    description: "Automated 0DTE scalping bot with 9-signal stack, XSP fallback, and execution circuit breakers.",
    category: "BOT",
    tier: "LABS_PRO",
    pricingModel: "MONTHLY",
    priceOnetime: null,
    priceMonthly: 9700,
    whopProductId: null,
    stripePriceId: process.env.STRIPE_LABS_SPX_PRICE_ID ?? "",
    isActive: true,
    isFeatured: false,
    sortOrder: 4,
    platforms: ["alpaca", "web"],
    features: ["9-signal entry stack", "XSP fallback", "Signal registry integration", "Kill switch", "Max-loss circuit breaker"],
    metadata: {},
  },
  {
    slug: "iron-condor-builder",
    name: "Iron Condor Builder Bot",
    description: "IV-rank triggered iron condor construction across SPX, NDX, RUT, SPY, QQQ, and IWM.",
    category: "BOT",
    tier: "LABS_PRO",
    pricingModel: "BUNDLED",
    priceOnetime: null,
    priceMonthly: null,
    whopProductId: null,
    stripePriceId: null,
    isActive: true,
    isFeatured: false,
    sortOrder: 5,
    platforms: ["alpaca", "web"],
    features: ["Multi-index support", "IV rank triggered entry", "Automatic wing width sizing", "Position tracking dashboard"],
    metadata: {},
  },
];

async function main() {
  console.log("Seeding EdgeFlow Labs products...\n");
  for (const product of PRODUCTS) {
    await prisma.labsProduct.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
    console.log(`  ${product.name} (${product.tier}, ${product.pricingModel})`);
  }
  console.log("\nLabs seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
