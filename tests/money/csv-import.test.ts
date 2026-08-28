import { describe, expect, it } from "vitest";
import {
  detectDateFormat,
  importCsv,
  inferMapping,
  parseCsv,
  parseDateToIso,
} from "../../src/lib/money/csv-import";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and CRLF", () => {
    const text = 'Date,Description,Amount\r\n03/04/2026,"COSTCO WHSE #1234, LOS ANGELES",-142.18\r\n03/05/2026,"HE SAID ""HI"" CAFE",-8.45\r\n';
    const { headers, rows } = parseCsv(text);
    expect(headers).toEqual(["Date", "Description", "Amount"]);
    expect(rows).toHaveLength(2);
    expect(rows[0].Description).toBe("COSTCO WHSE #1234, LOS ANGELES");
    expect(rows[1].Description).toBe('HE SAID "HI" CAFE');
  });

  it("strips a BOM and ignores blank lines", () => {
    const { headers, rows } = parseCsv("\uFEFFDate,Amount\n\n01/01/2026,5.00\n\n");
    expect(headers[0]).toBe("Date");
    expect(rows).toHaveLength(1);
  });
});

describe("inferMapping", () => {
  it("picks a single signed amount column", () => {
    const mapping = inferMapping(["Transaction Date", "Description", "Amount", "Category"]);
    expect(mapping.date).toBe("Transaction Date");
    expect(mapping.description).toBe("Description");
    expect(mapping.amount).toBe("Amount");
    expect(mapping.category).toBe("Category");
  });

  it("prefers a debit/credit pair when both are present", () => {
    const mapping = inferMapping(["Posted Date", "Payee", "Debit", "Credit"]);
    expect(mapping.debit).toBe("Debit");
    expect(mapping.credit).toBe("Credit");
    expect(mapping.amount).toBeUndefined();
  });
});

describe("parseDateToIso", () => {
  it("parses the formats banks export", () => {
    expect(parseDateToIso("03/04/2026", "MDY")).toBe("2026-03-04");
    expect(parseDateToIso("04/03/2026", "DMY")).toBe("2026-03-04");
    expect(parseDateToIso("2026-03-04")).toBe("2026-03-04");
    expect(parseDateToIso("4 Mar 2026")).toBe("2026-03-04");
    expect(parseDateToIso("Mar 4, 2026")).toBe("2026-03-04");
    expect(parseDateToIso("3/4/26", "MDY")).toBe("2026-03-04");
  });

  it("self-corrects an impossible month", () => {
    expect(parseDateToIso("25/03/2026", "MDY")).toBe("2026-03-25");
  });

  it("rejects impossible dates rather than rolling them over", () => {
    expect(parseDateToIso("02/30/2026", "MDY")).toBeNull();
    expect(parseDateToIso("not a date")).toBeNull();
    expect(parseDateToIso("")).toBeNull();
  });

  it("detects DMY files from an unambiguous row", () => {
    expect(detectDateFormat(["01/02/2026", "25/03/2026"])).toBe("DMY");
    expect(detectDateFormat(["01/02/2026", "03/25/2026"])).toBe("MDY");
  });
});

describe("importCsv", () => {
  const csv = [
    "Transaction Date,Description,Amount",
    "03/04/2026,SQ *BLUE BOTTLE COFFEE LOS ANGELES CA,-6.45",
    "03/04/2026,SQ *BLUE BOTTLE COFFEE LOS ANGELES CA,-6.45",
    '03/05/2026,"COSTCO WHSE #1234, LOS ANGELES",-142.18',
    '03/06/2026,PAYROLL DEPOSIT,"3,200.00"',
  ].join("\n");

  const mapping = { date: "Transaction Date", description: "Description", amount: "Amount" };

  function hashesOf(result: ReturnType<typeof importCsv>): Set<string> {
    return new Set(result.transactions.map((transaction) => transaction.dedupeHash));
  }

  it("imports rows with correct signs and normalized names", () => {
    const result = importCsv(csv, { accountId: "acct_1", mapping });
    expect(result.errors).toHaveLength(0);
    expect(result.transactions).toHaveLength(4);
    expect(result.transactions[0].amountCents).toBe(-645);
    expect(result.transactions[0].normalizedName).toBe("blue bottle coffee");
    expect(result.transactions[3].amountCents).toBe(320000);
    expect(result.dateRange).toEqual({ start: "2026-03-04", end: "2026-03-06" });
  });

  it("keeps two identical same-day coffees as separate transactions", () => {
    const result = importCsv(csv, { accountId: "acct_1", mapping });
    const coffees = result.transactions.filter((transaction) => transaction.normalizedName === "blue bottle coffee");
    expect(coffees).toHaveLength(2);
    expect(coffees[0].ordinal).toBe(0);
    expect(coffees[1].ordinal).toBe(1);
    expect(coffees[0].dedupeHash).not.toBe(coffees[1].dedupeHash);
  });

  it("re-importing the same file is a no-op", () => {
    const first = importCsv(csv, { accountId: "acct_1", mapping });
    const second = importCsv(csv, { accountId: "acct_1", mapping, existingHashes: hashesOf(first) });
    expect(second.transactions).toHaveLength(0);
    expect(second.skippedDuplicates).toBe(4);
  });

  it("adds only new rows when the second file overlaps partially", () => {
    const first = importCsv(csv, { accountId: "acct_1", mapping });
    const overlapping = [
      "Transaction Date,Description,Amount",
      '03/06/2026,PAYROLL DEPOSIT,"3,200.00"',
      "03/07/2026,NETFLIX.COM,-15.49",
    ].join("\n");
    const second = importCsv(overlapping, { accountId: "acct_1", mapping, existingHashes: hashesOf(first) });
    expect(second.skippedDuplicates).toBe(1);
    expect(second.transactions).toHaveLength(1);
    expect(second.transactions[0].normalizedName).toBe("netflix com");
  });

  it("lets a genuinely extra repeat purchase through on a fresh ordinal", () => {
    const first = importCsv(csv, { accountId: "acct_1", mapping });
    const withThird = [
      "Transaction Date,Description,Amount",
      "03/04/2026,SQ *BLUE BOTTLE COFFEE LOS ANGELES CA,-6.45",
      "03/04/2026,SQ *BLUE BOTTLE COFFEE LOS ANGELES CA,-6.45",
      "03/04/2026,SQ *BLUE BOTTLE COFFEE LOS ANGELES CA,-6.45",
    ].join("\n");
    const second = importCsv(withThird, { accountId: "acct_1", mapping, existingHashes: hashesOf(first) });
    expect(second.skippedDuplicates).toBe(2);
    expect(second.transactions).toHaveLength(1);
    expect(second.transactions[0].ordinal).toBe(2);
  });

  it("treats debit/credit columns as outflow and inflow", () => {
    const dc = ["Date,Payee,Debit,Credit", "03/04/2026,RENT,2400.00,", "03/06/2026,PAYROLL,,3200.00"].join("\n");
    const result = importCsv(dc, {
      accountId: "acct_1",
      mapping: { date: "Date", description: "Payee", debit: "Debit", credit: "Credit" },
    });
    expect(result.errors).toHaveLength(0);
    expect(result.transactions[0].amountCents).toBe(-240000);
    expect(result.transactions[1].amountCents).toBe(320000);
  });

  it("inverts sign for credit-card exports that report charges positive", () => {
    const result = importCsv(["Date,Description,Amount", "03/04/2026,AMAZON,42.10"].join("\n"), {
      accountId: "acct_card",
      mapping: { date: "Date", description: "Description", amount: "Amount", invertAmountSign: true },
    });
    expect(result.transactions[0].amountCents).toBe(-4210);
  });

  it("reports bad rows by row number without aborting import", () => {
    const messy = [
      "Date,Description,Amount",
      "03/04/2026,GOOD ROW,-10.00",
      "not-a-date,BAD DATE,-10.00",
      "03/05/2026,,-10.00",
      "03/06/2026,BAD AMOUNT,abc",
      "03/07/2026,ZERO ROW,0.00",
    ].join("\n");
    const result = importCsv(messy, { accountId: "acct_1", mapping: { date: "Date", description: "Description", amount: "Amount" } });
    expect(result.transactions).toHaveLength(1);
    expect(result.errors).toHaveLength(4);
    expect(result.errors.map((error) => error.rowNumber)).toEqual([3, 4, 5, 6]);
  });

  it("fails cleanly when mapping is incomplete", () => {
    const result = importCsv(csv, { accountId: "acct_1", mapping: { date: "Transaction Date", description: "Description" } });
    expect(result.transactions).toHaveLength(0);
    expect(result.errors[0].field).toBe("amount");
  });
});
