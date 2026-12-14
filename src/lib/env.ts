import { z } from "zod";

const booleanString = z
  .string()
  .optional()
  .transform((value) => value === "true");

const numberString = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  });

const envSchema = z.object({
  DATABASE_URL: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  NEXTAUTH_SECRET: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  BROKER_ENCRYPTION_KEY: z.string().optional(),
  TASTYTRADE_BASE_URL: z.url().default("https://api.tastyworks.com"),
  TASTYTRADE_SANDBOX_URL: z.url().default("https://api.cert.tastyworks.com"),
  TASTYTRADE_USE_SANDBOX: booleanString,
  BROKER_API_EXECUTION_ENABLED: booleanString,
  EDGEFLOW_CRON_SECRET: z.string().optional(),
  EDGEFLOW_WEBHOOK_SECRET: z.string().optional(),
  EDGEFLOW_MIN_SIGNAL_SCORE: numberString,
  DEFAULT_TRADER_ID: z.string().optional(),
  CRON_SECRET: z.string().optional(),
  RISK_MAX_DAILY_LOSS_USD: numberString,
  RISK_MAX_OPEN_POSITIONS: numberString,
  RISK_MIN_BUYING_POWER_USD: numberString,
  RISK_BLOCK_DUPLICATES: booleanString,
  STRIPE_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  WHOP_API_KEY: z.string().optional(),
  WHOP_API_BASE_URL: z.url().default("https://api.whop.com/api/v5"),
  WHOP_COMPANY_ID: z.string().optional(),
  WHOP_WEBHOOK_SECRET: z.string().optional(),
  WHOP_PRODUCT_ULTIMATE_BUNDLE_ID: z.string().optional(),
  WHOP_RECONCILIATION_LOOKBACK_DAYS: numberString,
  DISCORD_BOT_TOKEN: z.string().optional(),
  DISCORD_CLIENT_ID: z.string().optional(),
  DISCORD_CLIENT_SECRET: z.string().optional(),
  DISCORD_OAUTH_REDIRECT_URI: z.url().optional(),
  DISCORD_GUILD_ID: z.string().optional(),
  DISCORD_ROLE_GEX_MEMBER_ID: z.string().optional(),
  DISCORD_ROLE_MARKET_INTELLIGENCE_ID: z.string().optional(),
  DISCORD_ROLE_DAILY_INTELLIGENCE_ID: z.string().optional(),
  DISCORD_ROLE_LABS_INTELLIGENCE_BUNDLE_ID: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  SENTRY_AUTH_TOKEN: z.string().optional()
});

export const env = envSchema.parse(process.env);

export function hasSupabaseServerEnv() {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
