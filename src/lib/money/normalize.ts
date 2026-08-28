import { createHash } from "node:crypto";
import type { Cents, IsoDate } from "./types";

export const NORMALIZER_VERSION = 1;

const LEADING_NOISE = [
  "POS DEBIT",
  "POS PURCHASE",
  "POS",
  "DEBIT CARD PURCHASE",
  "CHECKCARD",
  "CHECK CARD",
  "PURCHASE AUTHORIZED ON",
  "PURCHASE AUTHORIZED",
  "RECURRING PAYMENT",
  "RECURRING",
  "PREAUTHORIZED DEBIT",
  "ACH DEBIT",
  "ACH CREDIT",
  "ELECTRONIC PAYMENT",
  "WEB PAYMENT",
  "WEB PYMT",
  "ONLINE PAYMENT",
  "CARD PURCHASE",
  "DEBIT PURCHASE",
  "VISA PURCHASE",
];

const PROCESSOR_PREFIX = /^(SQ|SQC|TST|PY|PP|PAYPAL|SP|IN|EB|WPY|GOOGLE|APLPAY|WWW)\s*\*+\s*/i;

const US_STATES = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA",
  "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT",
  "VA", "WA", "WV", "WI", "WY", "DC",
]);

const CITY_PHRASES = new Set([
  "LOS ANGELES", "NEW YORK", "SAN FRANCISCO", "SAN DIEGO", "SAN JOSE", "SANTA MONICA",
  "LONG BEACH", "LAS VEGAS", "SALT LAKE CITY", "KANSAS CITY", "OKLAHOMA CITY",
  "SAN ANTONIO", "FORT WORTH", "EL PASO", "NEW ORLEANS", "VIRGINIA BEACH",
  "COLORADO SPRINGS", "ST LOUIS", "ST PAUL", "SAN BERNARDINO", "BATON ROUGE",
  "DES MOINES", "GRAND RAPIDS", "WEST HOLLYWOOD", "BEVERLY HILLS", "CULVER CITY",
  "HUNTINGTON BEACH", "NEWPORT BEACH", "SANTA ANA", "SANTA BARBARA", "SANTA CLARA",
  "PALO ALTO", "MOUNTAIN VIEW", "WALNUT CREEK", "SHERMAN OAKS", "STUDIO CITY",
  "CHICAGO", "HOUSTON", "PHOENIX", "PHILADELPHIA", "DALLAS", "AUSTIN", "JACKSONVILLE",
  "COLUMBUS", "CHARLOTTE", "INDIANAPOLIS", "SEATTLE", "DENVER", "BOSTON", "PORTLAND",
  "NASHVILLE", "DETROIT", "MEMPHIS", "LOUISVILLE", "MILWAUKEE", "ALBUQUERQUE",
  "TUCSON", "FRESNO", "SACRAMENTO", "MESA", "ATLANTA", "OMAHA", "RALEIGH", "MIAMI",
  "OAKLAND", "MINNEAPOLIS", "TULSA", "WICHITA", "ARLINGTON", "TAMPA", "HONOLULU",
  "ANAHEIM", "PITTSBURGH", "CINCINNATI", "ORLANDO", "IRVINE", "GLENDALE", "CHANDLER",
  "SCOTTSDALE", "RENO", "BOISE", "RICHMOND", "SPOKANE", "MODESTO", "FONTANA",
  "OXNARD", "MORENO VALLEY", "HUNTSVILLE", "TACOMA", "FAYETTEVILLE", "CHESAPEAKE",
  "PASADENA", "TORRANCE", "BURBANK", "INGLEWOOD", "VENTURA", "BAKERSFIELD",
  "STOCKTON", "RIVERSIDE", "ANAHEIM HILLS", "COSTA MESA", "BREA", "WHITTIER",
  "ONLINE", "INTERNET",
]);

const GENERIC_SUFFIXES = new Set(["STORE", "STORES", "INC", "LLC", "LLP", "LTD", "CORP", "COMPANY", "CO", "GROUP", "THE"]);

export function normalizeMerchant(raw: string | null | undefined): string {
  if (!raw) return "";
  let s = raw.toUpperCase().trim();

  for (const prefix of LEADING_NOISE) {
    if (s.startsWith(`${prefix} `)) {
      s = s.slice(prefix.length + 1);
      break;
    }
  }

  s = s.replace(PROCESSOR_PREFIX, "");
  s = s.replace(/\*+/g, " ");
  s = s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, " ");
  s = s.replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, " ");
  s = s.replace(/\b[X#*]{2,}\s*\d+\b/g, " ");
  s = s.replace(/\bCARD\s*\d+\b/g, " ");
  s = s.replace(/\b(REF|AUTH|TRACE|ID|CONF)\s*#?\s*[A-Z0-9]{4,}\b/g, " ");
  s = s.replace(/\b\d{5}(-\d{4})?\b/g, " ");
  s = s.replace(/#\s*\d+/g, " ");
  s = s.replace(/\b\d{3,}\b/g, " ");
  s = s.replace(/\b(USA?|U S A)\b/g, " ");
  s = s.replace(/[^A-Z0-9&' ]+/g, " ");
  s = s.replace(/\s+/g, " ").trim();

  let tokens = s.split(" ").filter(Boolean);

  while (tokens.length > 1) {
    const last = tokens[tokens.length - 1];
    if (last.length === 2 && US_STATES.has(last)) tokens.pop();
    else break;
  }

  let strippedCity = true;
  while (strippedCity && tokens.length > 1) {
    strippedCity = false;
    for (let len = 3; len >= 1; len--) {
      if (tokens.length <= len) continue;
      if (CITY_PHRASES.has(tokens.slice(-len).join(" "))) {
        tokens = tokens.slice(0, -len);
        strippedCity = true;
        break;
      }
    }
  }

  while (tokens.length > 1 && GENERIC_SUFFIXES.has(tokens[tokens.length - 1])) tokens.pop();
  while (tokens.length > 1 && tokens[tokens.length - 1].length === 1) tokens.pop();

  return tokens.join(" ").toLowerCase();
}

export function toDisplayName(normalized: string): string {
  if (!normalized) return "Unknown";
  return normalized.split(" ").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
}

export interface DedupeKeyInput {
  accountId: string;
  postedOn: IsoDate;
  amountCents: Cents;
  normalizedName: string;
  ordinal: number;
}

export function dedupeKey(input: DedupeKeyInput): string {
  return [
    input.accountId,
    input.postedOn,
    String(Math.round(input.amountCents)),
    input.normalizedName,
    String(input.ordinal),
    `v${NORMALIZER_VERSION}`,
  ].join("|");
}

export function dedupeHash(input: DedupeKeyInput): string {
  return createHash("sha256").update(dedupeKey(input)).digest("hex");
}

export function identityKey(input: Omit<DedupeKeyInput, "ordinal">): string {
  return [
    input.accountId,
    input.postedOn,
    String(Math.round(input.amountCents)),
    input.normalizedName,
  ].join("|");
}
