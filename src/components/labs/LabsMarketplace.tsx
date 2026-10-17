"use client";

import { useEffect, useState } from "react";

interface LabsProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: "INDICATOR" | "BOT" | "SUITE" | "SIGNAL";
  tier: "FREE" | "LABS" | "LABS_PRO" | "LABS_ELITE";
  pricingModel: "ONE_TIME" | "MONTHLY" | "BUNDLED";
  priceOnetime: number | null;
  priceMonthly: number | null;
  isFeatured: boolean;
  platforms: string[];
  features: string[];
}

interface LicenseMap {
  [slug: string]: {
    productSlug: string;
    source: string;
    expiresAt: string | null;
  };
}

type LoadState = {
  products: LabsProduct[];
  licenses: LicenseMap;
  loading: boolean;
};

const CATEGORY_ICONS: Record<string, string> = { INDICATOR: "Chart", BOT: "Bot", SUITE: "Suite", SIGNAL: "Signal" };
const TIER_COLORS: Record<string, string> = { FREE: "#6B7E8A", LABS: "#C9A84C", LABS_PRO: "#7B68AA", LABS_ELITE: "#A05A5A" };
const PLATFORM_LABELS: Record<string, string> = { tradingview: "TradingView", alpaca: "Alpaca", web: "Web" };

async function loadLabs(): Promise<LoadState> {
  const [productsRes, licensesRes] = await Promise.all([
    fetch("/api/labs/products", { cache: "no-store" }),
    fetch("/api/labs/licenses", { cache: "no-store" }),
  ]);
  const productsData = productsRes.ok ? await productsRes.json() : { products: [] };
  const licensesData = licensesRes.ok ? await licensesRes.json() : { licenses: {} };

  return {
    products: productsData.products ?? [],
    licenses: licensesData.licenses ?? {},
    loading: false,
  };
}

export function LabsMarketplace() {
  const [state, setState] = useState<LoadState>({ products: [], licenses: {}, loading: true });
  const [filter, setFilter] = useState("ALL");

  async function refresh() {
    setState(await loadLabs());
  }

  useEffect(() => {
    refresh();
  }, []);

  const categories = ["ALL", "INDICATOR", "BOT", "SUITE"];
  const filtered = filter === "ALL" ? state.products : state.products.filter((product) => product.category === filter);
  const featured = state.products.find((product) => product.isFeatured);

  return (
    <div style={{ minHeight: "calc(100vh - 52px)", background: "#0A0F1E", padding: "28px 24px" }}>
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <p style={eyebrow}>EdgeFlow Labs</p>
        <h1 style={title}>Tools & Intelligence</h1>
        <p style={subtitle}>Indicators, bots, and intelligence suites built for EdgeFlow traders.</p>

        {featured && !state.licenses[featured.slug] && (
          <FeaturedCard product={featured} onPurchase={(slug) => handlePurchase(slug)} />
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              style={{
                padding: "7px 14px",
                borderRadius: 6,
                border: "none",
                background: filter === cat ? "#C9A84C" : "#111827",
                color: filter === cat ? "#0A0F1E" : "#8B9BB4",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                fontWeight: filter === cat ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {cat === "ALL" ? "All" : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {state.loading ? (
          <PanelMessage title="Loading Labs..." body="Checking product catalog and licenses." />
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {filtered.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                isLicensed={Boolean(state.licenses[product.slug])}
                licenseSource={state.licenses[product.slug]?.source}
                onDownload={(slug) => handleDownload(slug)}
                onPurchase={(slug) => handlePurchase(slug)}
              />
            ))}
          </div>
        )}

        <div style={{ marginTop: 48, padding: 24, background: "#0C1320", border: "1px solid #1A2535", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <p style={{ ...eyebrow, color: "#6B7E8A", marginBottom: 6 }}>Also available on</p>
            <p style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 20, fontWeight: 700, color: "#EEF2FF", margin: "0 0 4px" }}>EdgeFlow Labs on Whop</p>
            <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#8B9BB4", margin: 0 }}>Entry-level versions of our tools before upgrading to the full platform.</p>
          </div>
          <a href="https://whop.com/edgeflow-labs" target="_blank" rel="noopener noreferrer" style={{ padding: "11px 22px", borderRadius: 8, background: "transparent", border: "1px solid #C9A84C66", color: "#C9A84C", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, textDecoration: "none", whiteSpace: "nowrap" }}>
            Browse Whop store
          </a>
        </div>
      </div>
    </div>
  );
}

const eyebrow = {
  fontFamily: "Inter, sans-serif",
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.14em",
  color: "#C9A84C",
  margin: "0 0 8px",
  textTransform: "uppercase" as const,
};

const title = {
  fontFamily: '"Playfair Display", Georgia, serif',
  fontSize: 32,
  fontWeight: 700,
  color: "#EEF2FF",
  margin: "0 0 8px",
};

const subtitle = {
  fontFamily: "Inter, sans-serif",
  fontSize: 14,
  color: "#8B9BB4",
  margin: "0 0 32px",
};

function FeaturedCard({ product, onPurchase }: { product: LabsProduct; onPurchase: (slug: string) => void }) {
  return (
    <div style={{ padding: 28, background: "#0C1320", border: "1px solid #C9A84C44", borderLeft: "2px solid #C9A84C", borderRadius: 12, marginBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
        <div style={{ flex: 1 }}>
          <p style={eyebrow}>Featured</p>
          <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 24, fontWeight: 700, color: "#EEF2FF", margin: "0 0 8px" }}>{product.name}</h2>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#8B9BB4", lineHeight: 1.6, margin: "0 0 16px" }}>{product.description}</p>
          <PlatformRow platforms={product.platforms} />
        </div>
        <div style={{ flexShrink: 0, textAlign: "right" }}>
          <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 28, fontWeight: 700, color: "#C9A84C", marginBottom: 12 }}>{formatPrice(product)}</div>
          <button onClick={() => onPurchase(product.slug)} style={primaryButton}>Get now</button>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, isLicensed, licenseSource, onDownload, onPurchase }: {
  product: LabsProduct;
  isLicensed: boolean;
  licenseSource?: string;
  onDownload: (slug: string) => void;
  onPurchase: (slug: string) => void;
}) {
  const tierColor = TIER_COLORS[product.tier] ?? "#8B9BB4";
  return (
    <div style={{ padding: 20, background: "#0C1320", border: `1px solid ${isLicensed ? `${tierColor}55` : "#1A2535"}`, borderRadius: 10, borderLeft: `2px solid ${isLicensed ? tierColor : "#1A2535"}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#8B9BB4" }}>{CATEGORY_ICONS[product.category]}</span>
        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 700, color: tierColor, letterSpacing: "0.1em", textTransform: "uppercase" }}>{product.tier.replace("_", " ")}</span>
      </div>
      <h3 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 16, fontWeight: 700, color: "#EEF2FF", margin: "0 0 6px" }}>{product.name}</h3>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#8B9BB4", lineHeight: 1.55, margin: "0 0 14px" }}>{product.description}</p>
      <ul style={{ margin: "0 0 16px", padding: "0 0 0 14px" }}>
        {product.features.slice(0, 3).map((feature, index) => (
          <li key={index} style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#6B7E8A", lineHeight: 1.5 }}>{feature}</li>
        ))}
      </ul>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 16, fontWeight: 700, color: isLicensed ? tierColor : "#C9A84C" }}>{isLicensed ? "Licensed" : formatPrice(product)}</span>
        {isLicensed ? (
          <button onClick={() => onDownload(product.slug)} style={{ ...primaryButton, padding: "8px 14px", background: tierColor }}>Download</button>
        ) : product.pricingModel === "BUNDLED" ? (
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#6B7E8A" }}>Included in Pro</span>
        ) : (
          <button onClick={() => onPurchase(product.slug)} style={{ ...primaryButton, padding: "8px 14px" }}>Get now</button>
        )}
      </div>
      {isLicensed && licenseSource === "WHOP" && <p style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: "#6B7E8A", margin: "8px 0 0" }}>Licensed via Whop</p>}
    </div>
  );
}

function PlatformRow({ platforms }: { platforms: string[] }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {platforms.map((platform) => (
        <span key={platform} style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#8B9BB4", background: "#111827", padding: "3px 9px", borderRadius: 4, border: "1px solid #1A2535" }}>{PLATFORM_LABELS[platform] ?? platform}</span>
      ))}
    </div>
  );
}

const primaryButton = {
  padding: "12px 24px",
  borderRadius: 8,
  border: "none",
  background: "#C9A84C",
  color: "#0A0F1E",
  fontFamily: "Inter, sans-serif",
  fontWeight: 700,
  fontSize: 14,
  cursor: "pointer",
  whiteSpace: "nowrap" as const,
};

function formatPrice(product: LabsProduct): string {
  if (product.pricingModel === "ONE_TIME" && product.priceOnetime) return `$${(product.priceOnetime / 100).toFixed(0)}`;
  if (product.pricingModel === "MONTHLY" && product.priceMonthly) return `$${(product.priceMonthly / 100).toFixed(0)}/mo`;
  if (product.pricingModel === "BUNDLED") return "Bundled";
  return "Free";
}

async function handleDownload(slug: string) {
  const res = await fetch(`/api/labs/download/${slug}`, { method: "POST" });
  const data = await res.json();
  if (data.downloadUrl) window.open(data.downloadUrl, "_blank");
  else window.alert(data.error ?? "Download unavailable. Contact support.");
}

async function handlePurchase(slug: string) {
  const res = await fetch("/api/labs/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug, returnUrl: window.location.href }),
  });
  const data = await res.json();
  if (data.url) window.location.href = data.url;
  else window.alert(data.error ?? "Checkout unavailable.");
}

function PanelMessage({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ padding: "48px 0", textAlign: "center", border: "1px dashed #1A2535", borderRadius: 12 }}>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 18, color: "#8B9BB4", margin: "0 0 8px" }}>{title}</p>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#6B7E8A", margin: 0 }}>{body}</p>
    </div>
  );
}
