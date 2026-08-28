import { centsToNumber } from "./money";
import type { Cents, IsoDate } from "./types";

export type Cadence = "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "QUARTERLY" | "ANNUAL" | "IRREGULAR";
export type AmountStability = "FIXED" | "VARIABLE";

export interface RecurringInput {
  id: string;
  postedOn: IsoDate;
  amountCents: Cents;
  merchantId: string | null;
  normalizedName: string;
  displayName?: string | null;
  categoryId?: string | null;
  categorySlug?: string | null;
  isTransfer?: boolean;
}

export interface RecurringSeries {
  merchantKey: string;
  merchantId: string | null;
  displayName: string;
  categoryId: string | null;
  categorySlug: string | null;
  cadence: Cadence;
  medianIntervalDays: number;
  occurrences: number;
  transactionIds: string[];
  averageAmount: number;
  lastAmount: number;
  monthlyEquivalent: number;
  amountStability: AmountStability;
  firstSeen: IsoDate;
  lastSeen: IsoDate;
  nextExpected: IsoDate | null;
  isActive: boolean;
  confidence: number;
  priceChange: { from: number; to: number; percent: number } | null;
}

export interface RecurringOptions {
  minOccurrences?: number;
  inactiveAfterCycles?: number;
  priceChangeThreshold?: number;
}

const CADENCE_BANDS: Array<{ cadence: Cadence; min: number; max: number; perMonth: number }> = [
  { cadence: "WEEKLY", min: 5, max: 9, perMonth: 52 / 12 },
  { cadence: "BIWEEKLY", min: 12, max: 17, perMonth: 26 / 12 },
  { cadence: "MONTHLY", min: 26, max: 34, perMonth: 1 },
  { cadence: "QUARTERLY", min: 84, max: 98, perMonth: 1 / 3 },
  { cadence: "ANNUAL", min: 350, max: 380, perMonth: 1 / 12 },
];

function toDays(iso: IsoDate): number {
  return Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
}

function fromDays(days: number): IsoDate {
  return new Date(days * 86_400_000).toISOString().slice(0, 10);
}

function addMonths(iso: IsoDate, months: number): IsoDate {
  const [year, month, day] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

function projectNext(lastSeen: IsoDate, cadence: Cadence, medianInterval: number): IsoDate {
  if (cadence === "MONTHLY") return addMonths(lastSeen, 1);
  if (cadence === "QUARTERLY") return addMonths(lastSeen, 3);
  if (cadence === "ANNUAL") return addMonths(lastSeen, 12);
  return fromDays(toDays(lastSeen) + medianInterval);
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function classifyCadence(intervalDays: number): { cadence: Cadence; perMonth: number } {
  for (const band of CADENCE_BANDS) {
    if (intervalDays >= band.min && intervalDays <= band.max) {
      return { cadence: band.cadence, perMonth: band.perMonth };
    }
  }
  return { cadence: "IRREGULAR", perMonth: intervalDays > 0 ? 30.44 / intervalDays : 0 };
}

export function detectRecurring(
  transactions: RecurringInput[],
  today: IsoDate,
  options: RecurringOptions = {},
): RecurringSeries[] {
  const minOccurrences = options.minOccurrences ?? 3;
  const inactiveAfterCycles = options.inactiveAfterCycles ?? 2;
  const priceChangeThreshold = options.priceChangeThreshold ?? 0.05;
  const groups = new Map<string, RecurringInput[]>();

  for (const transaction of transactions) {
    if (transaction.isTransfer || transaction.amountCents >= 0 || !transaction.normalizedName) continue;
    const key = transaction.merchantId ?? `raw:${transaction.normalizedName}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(transaction);
    else groups.set(key, [transaction]);
  }

  const todayDays = toDays(today);
  const series: RecurringSeries[] = [];

  for (const [merchantKey, rawItems] of groups) {
    if (rawItems.length < minOccurrences) continue;
    const items = [...rawItems].sort((a, b) => a.postedOn.localeCompare(b.postedOn));
    const byDay = new Map<string, { day: number; cents: Cents; ids: string[] }>();

    for (const item of items) {
      const existing = byDay.get(item.postedOn);
      if (existing) {
        existing.cents += Math.abs(item.amountCents);
        existing.ids.push(item.id);
      } else {
        byDay.set(item.postedOn, {
          day: toDays(item.postedOn),
          cents: Math.abs(item.amountCents),
          ids: [item.id],
        });
      }
    }

    const points = [...byDay.entries()]
      .map(([iso, point]) => ({ iso, ...point }))
      .sort((a, b) => a.day - b.day);
    if (points.length < minOccurrences) continue;

    const intervals = points.slice(1).map((point, index) => point.day - points[index].day);
    const medianInterval = median(intervals);
    if (medianInterval <= 0) continue;

    const { cadence, perMonth } = classifyCadence(medianInterval);
    const tolerance = Math.max(2, medianInterval * 0.25);
    const regularity = intervals.filter((gap) => Math.abs(gap - medianInterval) <= tolerance).length / intervals.length;
    if (regularity < 0.6) continue;

    const amounts = points.map((point) => point.cents);
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const maxDeviation = Math.max(...amounts.map((amount) => Math.abs(amount - mean))) / (mean || 1);
    const amountStability: AmountStability = maxDeviation <= 0.05 ? "FIXED" : "VARIABLE";
    const lastPoint = points[points.length - 1];
    const isActive = todayDays <= lastPoint.day + medianInterval * inactiveAfterCycles;

    let priceChange: RecurringSeries["priceChange"] = null;
    if (points.length >= 3) {
      const priorMean = amounts.slice(0, -1).reduce((a, b) => a + b, 0) / (amounts.length - 1);
      const latest = amounts[amounts.length - 1];
      const delta = priorMean > 0 ? (latest - priorMean) / priorMean : 0;
      if (Math.abs(delta) >= priceChangeThreshold) {
        priceChange = {
          from: centsToNumber(Math.round(priorMean)),
          to: centsToNumber(latest),
          percent: Math.round(delta * 1000) / 1000,
        };
      }
    }

    let confidence = 0.5 + regularity * 0.35;
    if (amountStability === "FIXED") confidence += 0.1;
    if (cadence !== "IRREGULAR") confidence += 0.05;
    if (points.length >= 6) confidence += 0.05;

    const first = items[0];
    series.push({
      merchantKey,
      merchantId: first.merchantId,
      displayName: first.displayName ?? first.normalizedName,
      categoryId: first.categoryId ?? null,
      categorySlug: first.categorySlug ?? null,
      cadence,
      medianIntervalDays: medianInterval,
      occurrences: points.length,
      transactionIds: points.flatMap((point) => point.ids),
      averageAmount: centsToNumber(Math.round(mean)),
      lastAmount: centsToNumber(lastPoint.cents),
      monthlyEquivalent: Math.round(centsToNumber(Math.round(mean)) * perMonth * 100) / 100,
      amountStability,
      firstSeen: points[0].iso,
      lastSeen: lastPoint.iso,
      nextExpected: isActive ? projectNext(lastPoint.iso, cadence, medianInterval) : null,
      isActive,
      confidence: Math.min(1, Math.round(confidence * 100) / 100),
      priceChange,
    });
  }

  return series.sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
}

export function totalMonthlyRecurring(series: RecurringSeries[]): number {
  return Math.round(series.filter((item) => item.isActive).reduce((sum, item) => sum + item.monthlyEquivalent, 0) * 100) / 100;
}

export interface OverlapGroup {
  categorySlug: string;
  services: RecurringSeries[];
  combinedMonthly: number;
}

export function detectOverlappingServices(
  series: RecurringSeries[],
  categorySlugs: string[] = ["streaming", "subscriptions", "fitness"],
): OverlapGroup[] {
  const watch = new Set(categorySlugs);
  const groups = new Map<string, RecurringSeries[]>();

  for (const item of series) {
    if (!item.isActive || !item.categorySlug || !watch.has(item.categorySlug)) continue;
    const bucket = groups.get(item.categorySlug);
    if (bucket) bucket.push(item);
    else groups.set(item.categorySlug, [item]);
  }

  return [...groups.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([categorySlug, services]) => ({
      categorySlug,
      services: [...services].sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent),
      combinedMonthly: Math.round(services.reduce((sum, item) => sum + item.monthlyEquivalent, 0) * 100) / 100,
    }))
    .sort((a, b) => b.combinedMonthly - a.combinedMonthly);
}

export function detectLapsedSeries(series: RecurringSeries[]): RecurringSeries[] {
  return series.filter((item) => !item.isActive);
}
