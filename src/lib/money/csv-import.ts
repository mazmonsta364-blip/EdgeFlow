import { parseMoneyToCents } from "./money";
import { dedupeHash, identityKey, normalizeMerchant } from "./normalize";
import type { Cents, IsoDate, ParsedTransaction, RowError } from "./types";

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsv(text: string): ParsedCsv {
  const input = text.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === "\"") {
        if (input[i + 1] === "\"") {
          field += "\"";
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === "\"") inQuotes = true;
    else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\r") {
      // CRLF handled by LF.
    } else if (ch === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter(row => row.some(cell => cell.trim() !== ""));
  if (!nonEmpty.length) return { headers: [], rows: [] };
  const headers = nonEmpty[0].map(header => header.trim());
  const rows = nonEmpty.slice(1).map(row => {
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
      obj[header] = (row[index] ?? "").trim();
    });
    return obj;
  });
  return { headers, rows };
}

export type DateFormat = "ISO" | "MDY" | "DMY";

export interface ColumnMapping {
  date: string;
  description: string;
  amount?: string;
  debit?: string;
  credit?: string;
  category?: string;
  dateFormat?: DateFormat;
  invertAmountSign?: boolean;
}

const DATE_HEADERS = ["transaction date", "posted date", "post date", "date", "posting date"];
const DESC_HEADERS = ["description", "name", "merchant", "payee", "details", "memo", "transaction"];
const AMOUNT_HEADERS = ["amount", "transaction amount", "value"];
const DEBIT_HEADERS = ["debit", "withdrawal", "withdrawals", "money out", "charges"];
const CREDIT_HEADERS = ["credit", "deposit", "deposits", "money in", "payments"];
const CATEGORY_HEADERS = ["category", "type"];

function pick(headers: string[], candidates: string[]): string | undefined {
  const lower = headers.map(header => header.toLowerCase().trim());
  for (const candidate of candidates) {
    const index = lower.indexOf(candidate);
    if (index >= 0) return headers[index];
  }
  for (const candidate of candidates) {
    const index = lower.findIndex(header => header.includes(candidate));
    if (index >= 0) return headers[index];
  }
  return undefined;
}

export function inferMapping(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};
  mapping.date = pick(headers, DATE_HEADERS);
  mapping.description = pick(headers, DESC_HEADERS);
  const amount = pick(headers, AMOUNT_HEADERS);
  const debit = pick(headers, DEBIT_HEADERS);
  const credit = pick(headers, CREDIT_HEADERS);
  if (debit && credit) {
    mapping.debit = debit;
    mapping.credit = credit;
  } else if (amount) {
    mapping.amount = amount;
  } else if (debit || credit) {
    mapping.debit = debit;
    mapping.credit = credit;
  }
  const category = pick(headers, CATEGORY_HEADERS);
  if (category) mapping.category = category;
  return mapping;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function normalizeYear(y: number): number {
  if (y >= 1000) return y;
  return y < 70 ? 2000 + y : 1900 + y;
}

function isRealDate(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function parseDateToIso(raw: string, format: DateFormat = "MDY"): IsoDate | null {
  if (!raw) return null;
  const s = raw.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    return isRealDate(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null;
  }

  const named = /^(\d{1,2})[\s-]([A-Za-z]{3,})[\s-](\d{2,4})$/.exec(s);
  if (named) {
    const month = MONTHS[named[2].slice(0, 3).toLowerCase()];
    const y = normalizeYear(Number(named[3]));
    const d = Number(named[1]);
    return month && isRealDate(y, month, d) ? `${y}-${pad(month)}-${pad(d)}` : null;
  }

  const namedFirst = /^([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{2,4})$/.exec(s);
  if (namedFirst) {
    const month = MONTHS[namedFirst[1].slice(0, 3).toLowerCase()];
    const y = normalizeYear(Number(namedFirst[3]));
    const d = Number(namedFirst[2]);
    return month && isRealDate(y, month, d) ? `${y}-${pad(month)}-${pad(d)}` : null;
  }

  const slash = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(s);
  if (!slash) return null;
  let a = Number(slash[1]);
  let b = Number(slash[2]);
  const y = normalizeYear(Number(slash[3]));
  if (format === "DMY") [a, b] = [b, a];
  let m = a;
  let d = b;
  if (m > 12 && d <= 12) [m, d] = [d, m];
  return isRealDate(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null;
}

export function detectDateFormat(values: string[]): DateFormat {
  let sawIso = false;
  for (const value of values) {
    if (/^\d{4}-\d{1,2}-\d{1,2}/.test(value)) sawIso = true;
    const match = /^(\d{1,2})[\/.-](\d{1,2})[\/.-]\d{2,4}$/.exec(value.trim());
    if (!match) continue;
    const a = Number(match[1]);
    const b = Number(match[2]);
    if (a > 12 && b <= 12) return "DMY";
    if (b > 12 && a <= 12) return "MDY";
  }
  return sawIso ? "ISO" : "MDY";
}

export interface ImportContext {
  accountId: string;
  mapping: ColumnMapping;
  existingHashes?: Set<string>;
}

export interface ImportResult {
  transactions: ParsedTransaction[];
  errors: RowError[];
  skippedDuplicates: number;
  rowCount: number;
  dateRange: { start: IsoDate; end: IsoDate } | null;
}

export function importCsv(text: string, ctx: ImportContext): ImportResult {
  const { headers, rows } = parseCsv(text);
  const errors: RowError[] = [];
  if (!headers.length) {
    return {
      transactions: [],
      errors: [{ rowNumber: 0, field: "file", message: "File is empty or unreadable." }],
      skippedDuplicates: 0,
      rowCount: 0,
      dateRange: null,
    };
  }

  const mapping = ctx.mapping;
  const missing: string[] = [];
  if (!mapping.date || !headers.includes(mapping.date)) missing.push("date");
  if (!mapping.description || !headers.includes(mapping.description)) missing.push("description");
  if (!mapping.amount && !mapping.debit && !mapping.credit) missing.push("amount");
  if (missing.length) {
    return {
      transactions: [],
      errors: missing.map(field => ({ rowNumber: 0, field, message: `Column mapping is missing a "${field}" column.` })),
      skippedDuplicates: 0,
      rowCount: rows.length,
      dateRange: null,
    };
  }

  const dateFormat = mapping.dateFormat ?? detectDateFormat(rows.map(row => row[mapping.date]));
  const staged: Array<{
    rowNumber: number;
    postedOn: IsoDate;
    amountCents: Cents;
    rawDescription: string;
    normalizedName: string;
    sourceCategory?: string;
  }> = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const rawDate = row[mapping.date] ?? "";
    const postedOn = parseDateToIso(rawDate, dateFormat);
    if (!postedOn) {
      errors.push({ rowNumber, field: "date", message: "Could not parse date.", raw: rawDate });
      return;
    }

    const rawDescription = (row[mapping.description] ?? "").trim();
    if (!rawDescription) {
      errors.push({ rowNumber, field: "description", message: "Description is empty." });
      return;
    }

    let amountCents: Cents | null = null;
    if (mapping.amount) {
      amountCents = parseMoneyToCents(row[mapping.amount]);
      if (amountCents === null) {
        errors.push({ rowNumber, field: "amount", message: "Could not parse amount.", raw: row[mapping.amount] });
        return;
      }
    } else {
      const debit = mapping.debit ? parseMoneyToCents(row[mapping.debit]) : null;
      const credit = mapping.credit ? parseMoneyToCents(row[mapping.credit]) : null;
      if (debit === null && credit === null) {
        errors.push({ rowNumber, field: "amount", message: "Row has neither a debit nor a credit value." });
        return;
      }
      amountCents = (debit ? -Math.abs(debit) : 0) + (credit ? Math.abs(credit) : 0);
    }

    if (amountCents === 0) {
      errors.push({ rowNumber, field: "amount", message: "Amount is zero; row skipped." });
      return;
    }
    if (mapping.invertAmountSign) amountCents = -amountCents;

    staged.push({
      rowNumber,
      postedOn,
      amountCents,
      rawDescription,
      normalizedName: normalizeMerchant(rawDescription),
      sourceCategory: mapping.category ? row[mapping.category] || undefined : undefined,
    });
  });

  const counts = new Map<string, number>();
  const existingHashes = ctx.existingHashes ?? new Set<string>();
  const transactions: ParsedTransaction[] = [];
  let skippedDuplicates = 0;

  for (const item of staged) {
    const key = identityKey({
      accountId: ctx.accountId,
      postedOn: item.postedOn,
      amountCents: item.amountCents,
      normalizedName: item.normalizedName,
    });
    const ordinal = counts.get(key) ?? 0;
    counts.set(key, ordinal + 1);
    const hash = dedupeHash({
      accountId: ctx.accountId,
      postedOn: item.postedOn,
      amountCents: item.amountCents,
      normalizedName: item.normalizedName,
      ordinal,
    });
    if (existingHashes.has(hash)) {
      skippedDuplicates++;
      continue;
    }
    transactions.push({ ...item, accountId: ctx.accountId, ordinal, dedupeHash: hash });
  }

  const dates = transactions.map(transaction => transaction.postedOn).sort();
  const dateRange = dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null;
  return { transactions, errors, skippedDuplicates, rowCount: rows.length, dateRange };
}
