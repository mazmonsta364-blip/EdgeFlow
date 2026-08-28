import type { Cents } from "./types";

export interface DecimalLike {
  toString(): string;
}

export function parseMoneyToCents(raw: string | number | null | undefined): Cents | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    return roundToCents(raw);
  }

  let s = raw.trim();
  if (!s) return null;

  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1).trim();
  }

  const crMatch = /\b(CR|DR)\s*$/i.exec(s);
  if (crMatch) {
    if (crMatch[1].toUpperCase() === "CR") negative = !negative;
    s = s.slice(0, crMatch.index).trim();
  }

  if (/^-?[\d.]+,\d{1,2}$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  }

  s = s.replace(/[^0-9.\-]/g, "");
  const minusCount = (s.match(/-/g) || []).length;
  if (minusCount > 0) {
    if (!s.startsWith("-") || minusCount > 1) return null;
    negative = !negative;
    s = s.slice(1);
  }

  if (s === "" || s === ".") return null;
  if (!/^\d*\.?\d*$/.test(s)) return null;

  const [intPart = "", fracRaw = ""] = s.split(".");
  if (intPart === "" && fracRaw === "") return null;

  let cents = Number(intPart || "0") * 100;
  if (fracRaw.length <= 2) {
    cents += Number((fracRaw + "00").slice(0, 2));
  } else {
    cents += Number(fracRaw.slice(0, 2)) + (Number(fracRaw[2]) >= 5 ? 1 : 0);
  }

  if (!Number.isFinite(cents)) return null;
  return negative ? -cents : cents;
}

export function roundToCents(dollars: number): Cents {
  const scaled = dollars * 100;
  return scaled < 0 ? -Math.round(-scaled) : Math.round(scaled);
}

export function centsToNumber(cents: Cents): number {
  return Math.round(cents) / 100;
}

export function centsToDecimalString(cents: Cents): string {
  const n = Math.round(cents);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export function decimalToCents(d: DecimalLike | null | undefined): Cents {
  if (d === null || d === undefined) return 0;
  const parsed = parseMoneyToCents(d.toString());
  return parsed ?? 0;
}

export function safeShare(part: Cents, total: Cents): number {
  if (!total) return 0;
  return Math.round((part / total) * 10000) / 10000;
}
