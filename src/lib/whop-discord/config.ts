import { env } from "@/lib/env";

export type EdgeFlowProductName =
  | "GEX Intelligence Suite"
  | "Market Intelligence"
  | "Daily Intelligence Suite"
  | "Intelligence Bundle";

export type ProductRoleConfig = {
  productName: EdgeFlowProductName;
  roleName: string;
  roleId?: string;
};

const productRoles: Record<EdgeFlowProductName, ProductRoleConfig> = {
  "GEX Intelligence Suite": {
    productName: "GEX Intelligence Suite",
    roleName: "GEX Member",
    roleId: env.DISCORD_ROLE_GEX_MEMBER_ID,
  },
  "Market Intelligence": {
    productName: "Market Intelligence",
    roleName: "Market Intelligence",
    roleId: env.DISCORD_ROLE_MARKET_INTELLIGENCE_ID,
  },
  "Daily Intelligence Suite": {
    productName: "Daily Intelligence Suite",
    roleName: "Daily Intelligence",
    roleId: env.DISCORD_ROLE_DAILY_INTELLIGENCE_ID,
  },
  "Intelligence Bundle": {
    productName: "Intelligence Bundle",
    roleName: "Labs Intelligence Bundle",
    roleId: env.DISCORD_ROLE_LABS_INTELLIGENCE_BUNDLE_ID,
  },
};

const aliases: Record<string, EdgeFlowProductName> = {
  "gex intelligence suite": "GEX Intelligence Suite",
  "market intelligence": "Market Intelligence",
  "daily intelligence suite": "Daily Intelligence Suite",
  "intelligence bundle": "Intelligence Bundle",
  "ultimate bundle": "Intelligence Bundle",
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export function roleForWhopProduct(productTitle: string, productId?: string): ProductRoleConfig | null {
  const envIdMap: Array<[string | undefined, EdgeFlowProductName]> = [
    [process.env.WHOP_PRODUCT_GEX_INTELLIGENCE_SUITE_ID, "GEX Intelligence Suite"],
    [process.env.WHOP_PRODUCT_MARKET_INTELLIGENCE_ID, "Market Intelligence"],
    [process.env.WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID, "Daily Intelligence Suite"],
    [process.env.WHOP_PRODUCT_INTELLIGENCE_BUNDLE_ID, "Intelligence Bundle"],
    [process.env.WHOP_PRODUCT_ULTIMATE_BUNDLE_ID, "Intelligence Bundle"],
  ];

  const matchedById = envIdMap.find(([configuredId]) => configuredId?.trim() && productId === configuredId.trim());
  if (matchedById) {
    return productRoles[matchedById[1]];
  }

  const canonicalName = aliases[normalize(productTitle)];
  if (!canonicalName || envIdMap.some(([configuredId, name]) => configuredId?.trim() && name === canonicalName)) return null;
  return productRoles[canonicalName];
}

export function assertDiscordRoleConfig(config: ProductRoleConfig) {
  if (!config.roleId) {
    throw new Error(`Missing Discord role ID for ${config.productName} (${config.roleName}).`);
  }
  if (!env.DISCORD_GUILD_ID) {
    throw new Error("DISCORD_GUILD_ID is required for Discord role management.");
  }
  if (!env.DISCORD_BOT_TOKEN) {
    throw new Error("DISCORD_BOT_TOKEN is required for Discord role management.");
  }
}

export const whopWebhookEvents = {
  activate: new Set(["membership.activated"]),
  deactivate: new Set(["membership.deactivated", "membership.expired", "membership.canceled"]),
  grace: new Set(["invoice.past_due", "membership.cancel_at_period_end_changed"]),
};
