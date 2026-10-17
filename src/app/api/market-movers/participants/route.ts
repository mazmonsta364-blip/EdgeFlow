import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";
import { personKey, sectorActivity } from "@/lib/market-movers/disclosure-summary";

type ParticipantKind = "CONGRESS" | "EXECUTIVE";

function dollars(value: number | null | undefined) {
  if (!value || value <= 0) return null;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${Math.round(value)}`;
}

function amountRange(low: number | null | undefined, high: number | null | undefined) {
  const left = dollars(low);
  const right = dollars(high);
  if (left && right) return `${left}-${right}`;
  return left ?? right ?? "Undisclosed range";
}

function daysBetween(later: Date, earlier: Date) {
  return Math.max(0, Math.round((later.getTime() - earlier.getTime()) / 86_400_000));
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Market Movers subscription required" }, { status: 403 });
  }

  const params = req.nextUrl.searchParams;
  const kind = params.get("kind")?.toUpperCase() as ParticipantKind | undefined;
  const query = params.get("q")?.trim().toLowerCase() ?? "";
  const person = params.get("person")?.trim() ?? "";
  const ticker = params.get("ticker")?.trim().toUpperCase();
  const rawLimit = Number(params.get("limit") ?? 24);
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 24;
  const now = new Date();
  const congressSince = new Date(now.getTime() - 180 * 86_400_000);
  const insiderSince = new Date(now.getTime() - 90 * 86_400_000);

  const [congressRows, insiderRows] = await Promise.all([
    kind === "EXECUTIVE"
      ? Promise.resolve([])
      : prisma.congressionalTrade.findMany({
          where: { disclosureDate: { gte: congressSince }, ...(person ? { representative: { contains: person.split(/\s+/).at(-1), mode: "insensitive" as const } } : {}) },
          orderBy: { disclosureDate: "desc" },
          take: 300,
        }),
    kind === "CONGRESS"
      ? Promise.resolve([])
      : prisma.insiderActivity.findMany({
          where: { filingDate: { gte: insiderSince }, ...(ticker ? { ticker } : {}), ...(person ? { insiderName: { contains: person.split(/\s+/).at(-1), mode: "insensitive" as const } } : {}) },
          orderBy: { filingDate: "desc" },
          take: 300,
        }),
  ]);

  const people = new Map<string, any>();

  for (const row of congressRows) {
    const name = row.representative;
    if (!name) continue;
    if (person && personKey(name) !== personKey(person)) continue;
    const key = `CONGRESS:${name}`;
    const existing = people.get(key) ?? {
      id: key,
      slug: slugify(name),
      kind: "CONGRESS",
      name,
      title: row.chamber === "SENATE" ? "Senator" : "House Representative",
      organization: row.chamber === "SENATE" ? "United States Senate" : "U.S. House of Representatives",
      party: row.party,
      disclosureLabel: "STOCK Act disclosure: members may report up to 45 days after the trade.",
      disclosureLagDays: row.disclosureLagDays ?? daysBetween(row.disclosureDate, row.transactionDate),
      initials: initials(name),
      recentTrades: [],
      holdings: new Map<string, { ticker: string; tradeCount: number; lastAction: string; lastDate: Date }>(),
      activityScore: 0,
    };

    existing.recentTrades.push({
      ticker: row.ticker,
      action: row.direction === "BUY" ? "Purchased" : "Sold",
      amount: amountRange(row.amountRangeLow, row.amountRangeHigh),
      transactionDate: row.transactionDate.toISOString(),
      disclosedDate: row.disclosureDate.toISOString(),
      sourceUrl: row.sourceUrl,
    });

    const holding = existing.holdings.get(row.ticker) ?? {
      ticker: row.ticker,
      tradeCount: 0,
      lastAction: row.direction === "BUY" ? "Purchased" : "Sold",
      lastDate: row.transactionDate,
    };
    holding.tradeCount += 1;
    if (row.transactionDate > holding.lastDate) {
      holding.lastAction = row.direction === "BUY" ? "Purchased" : "Sold";
      holding.lastDate = row.transactionDate;
    }
    existing.holdings.set(row.ticker, holding);
    existing.activityScore += Math.min(25, (row.amountRangeHigh ?? row.amountRangeLow ?? 0) / 10_000);
    people.set(key, existing);
  }

  for (const row of insiderRows) {
    const name = row.insiderName;
    if (!name) continue;
    if (person && personKey(name) !== personKey(person)) continue;
    const key = `EXECUTIVE:${name}:${row.ticker}`;
    const existing = people.get(key) ?? {
      id: key,
      slug: slugify(`${name}-${row.ticker}`),
      kind: "EXECUTIVE",
      name,
      title: row.role.replaceAll("_", " "),
      organization: row.ticker,
      party: null,
      disclosureLabel: "SEC Form 4 disclosure: insiders generally file within 2 business days.",
      disclosureLagDays: daysBetween(row.filingDate, row.transactionDate),
      initials: initials(name),
      recentTrades: [],
      holdings: new Map<string, { ticker: string; tradeCount: number; lastAction: string; lastDate: Date }>(),
      activityScore: 0,
    };

    existing.recentTrades.push({
      ticker: row.ticker,
      action: row.direction === "BUY" ? "Purchased" : "Sold",
      amount: dollars(row.totalValue) ?? "Value not reported",
      shares: row.shares,
      transactionDate: row.transactionDate.toISOString(),
      disclosedDate: row.filingDate.toISOString(),
      sourceUrl: row.sourceUrl,
    });

    const holding = existing.holdings.get(row.ticker) ?? {
      ticker: row.ticker,
      tradeCount: 0,
      lastAction: row.direction === "BUY" ? "Purchased" : "Sold",
      lastDate: row.transactionDate,
    };
    holding.tradeCount += 1;
    existing.holdings.set(row.ticker, holding);
    existing.activityScore += Math.min(35, (row.totalValue ?? 0) / 100_000);
    if (row.role === "CEO") existing.activityScore += 12;
    people.set(key, existing);
  }

  const participants = [...people.values()]
    .filter((person) => {
      if (!query) return true;
      return (
        person.name.toLowerCase().includes(query) ||
        person.organization.toLowerCase().includes(query) ||
        person.recentTrades.some((trade: any) => trade.ticker.toLowerCase().includes(query))
      );
    })
    .map((person) => ({
      ...person,
      transactionCount: person.recentTrades.length,
      latestDisclosure: person.recentTrades[0]?.disclosedDate ?? null,
      sectors: sectorActivity(person.recentTrades.map((trade: { ticker: string }) => trade.ticker)),
      activityScore: Math.min(100, Math.round(person.activityScore)),
      recentTrades: person.recentTrades.slice(0, 5),
      holdings: [...person.holdings.values()]
        .sort((a, b) => b.lastDate.getTime() - a.lastDate.getTime())
        .slice(0, 12)
        .map((holding) => ({
          ticker: holding.ticker,
          tradeCount: holding.tradeCount,
          lastAction: holding.lastAction,
          lastDate: holding.lastDate.toISOString(),
        })),
    }))
    .sort((a, b) => b.activityScore - a.activityScore || b.recentTrades.length - a.recentTrades.length)
    .slice(0, limit);

  return NextResponse.json({
    participants,
    count: participants.length,
    coverage: { congressDays: 180, executiveDays: 90, rowLimit: 300, checkedAt: now.toISOString(), basis: "Disclosed transaction count; not portfolio ownership or capital allocation." },
    disclosure: {
      congress: "Congressional trades are public disclosures and may lag the trade date by up to 45 days.",
      executive: "Executive trades are SEC Form 4 disclosures and generally lag by up to 2 business days.",
    },
  });
}
