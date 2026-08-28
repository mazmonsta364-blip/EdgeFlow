import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { buildAnnualReport, type AnnualReport, type LotReportRow } from "@/lib/tax/report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxYear = Number.parseInt(req.nextUrl.searchParams.get("year") ?? String(new Date().getFullYear()), 10);
  const format = req.nextUrl.searchParams.get("format") ?? "json";
  if (!Number.isFinite(taxYear) || taxYear < 2020 || taxYear > 2030) {
    return NextResponse.json({ error: "Invalid tax year" }, { status: 400 });
  }

  try {
    const report = await buildAnnualReport(userId, taxYear);

    if (format === "json") return NextResponse.json(report);
    if (format === "csv") {
      return new NextResponse(buildCsv(report), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="edgeflow-tax-${taxYear}.csv"`,
        },
      });
    }
    if (format === "pdf") {
      try {
        const pdf = await buildPdf(report);
        return new NextResponse(new Uint8Array(pdf), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="edgeflow-tax-${taxYear}.pdf"`,
          },
        });
      } catch {
        return NextResponse.json({ error: "PDF generation not yet configured" }, { status: 501 });
      }
    }

    return NextResponse.json({ error: "Invalid format" }, { status: 400 });
  } catch (error) {
    console.error("tax_report_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}

function buildCsv(report: AnnualReport): string {
  const rows: string[][] = [];
  rows.push(["EdgeFlow Tax Wallet - Annual Tax Report"]);
  rows.push([`Tax Year: ${report.taxYear}`]);
  rows.push([`Filing Status: ${report.filingStatus}`]);
  rows.push([`State: ${report.stateCode ?? "N/A"}`]);
  rows.push([`Generated: ${report.generatedAt}`]);
  rows.push([`Data Completeness: ${(report.dataCompleteness * 100).toFixed(0)}%`]);
  if (report.unresolvedTradeCount > 0) {
    rows.push([`NOTICE: ${report.unresolvedTradeCount} unresolved trade(s) excluded from totals`]);
  }
  rows.push([report.estimateDisclaimer], []);

  rows.push(["GAIN/LOSS SUMMARY"], ["Category", "Amount"]);
  rows.push(["Short-term net gain", money(report.summary.shortTermNetGain)]);
  rows.push(["Long-term net gain", money(report.summary.longTermNetGain)]);
  rows.push(["Section 1256 net gain", money(report.summary.section1256Net)]);
  rows.push(["Section 1256 long-term portion", money(report.summary.section1256LongTermPortion)]);
  rows.push(["Section 1256 short-term portion", money(report.summary.section1256ShortTermPortion)]);
  rows.push(["Ordinary trading income", money(report.summary.ordinaryTradingIncome)]);
  rows.push(["Deferred wash-sale losses", money(report.summary.deferredWashSaleLosses)]);
  rows.push(["Fees and expenses", money(report.summary.feesAndExpenses)], []);

  rows.push(["ESTIMATED TAX LIABILITY"], ["Item", "Amount"]);
  rows.push(["Federal ordinary income tax", money(report.liability.federalOrdinaryTax)]);
  rows.push(["Federal long-term capital gains tax", money(report.liability.federalLtcgTax)]);
  rows.push(["Total federal tax", money(report.liability.totalFederalTax)]);
  rows.push(["State tax", money(report.liability.stateTax)]);
  rows.push(["Total estimated tax", money(report.liability.totalTax)]);
  rows.push(["Effective total rate", percent(report.liability.effectiveTotalRate)]);
  rows.push(["Funding gap", money(report.liability.fundingGap)], []);

  rows.push(["QUARTERLY ESTIMATED PAYMENTS"], ["Quarter", "Due Date", "Projected", "Paid", "Status"]);
  report.quarterlyPayments.forEach(q => rows.push([
    `Q${q.quarter}`,
    q.dueDate,
    money(q.projectedAmount),
    q.paidAmount != null ? money(q.paidAmount) : "",
    q.status,
  ]));
  rows.push([]);

  rows.push(["BROKER SUMMARY"], ["Broker", "Trades", "Total Proceeds", "Total Cost Basis", "Net Gain/Loss"]);
  report.brokerSummary.forEach(b => rows.push([
    b.broker,
    String(b.lotCount),
    money(b.totalProceeds),
    money(b.totalCostBasis),
    money(b.totalRealizedGain),
  ]));
  rows.push([]);

  appendLots(rows, "SHORT-TERM TRADES", report.shortTermLots);
  appendLots(rows, "LONG-TERM TRADES", report.longTermLots);
  appendLots(rows, "SECTION 1256 CONTRACTS", report.section1256Lots);
  appendLots(rows, "ORDINARY INCOME", report.ordinaryIncomeLots);

  if (report.washSales.length) {
    rows.push(["WASH SALES - CPA REVIEW REQUIRED"]);
    rows.push(["Date Closed", "Ticker", "Realized Loss", "Disallowed Loss", "Note", "Replacement Trade ID"]);
    report.washSales.forEach(w => rows.push([
      w.closedAt,
      w.ticker,
      money(w.realizedGain),
      money(w.potentialDisallowedLoss),
      w.washSaleNote ?? "",
      w.replacementTradeId ?? "",
    ]));
  }

  return rows.map(row => row.map(csvCell).join(",")).join("\r\n");
}

function appendLots(rows: string[][], title: string, lots: LotReportRow[]) {
  if (!lots.length) return;
  rows.push([title]);
  rows.push([
    "Date Closed",
    "Ticker",
    "Underlying",
    "Asset Class",
    "Treatment",
    "Date Opened",
    "Days Held",
    "Quantity",
    "Proceeds",
    "Cost Basis",
    "Fees",
    "Realized Gain/Loss",
    "LT Portion",
    "ST Portion",
    "Wash Sale",
    "Disallowed Loss",
    "Broker",
  ]);
  lots.forEach(lot => rows.push([
    lot.closedAt,
    lot.ticker,
    lot.underlyingSymbol ?? "",
    lot.assetClass,
    lot.treatment,
    lot.openedAt ?? "",
    lot.holdingDays != null ? String(lot.holdingDays) : "",
    String(lot.quantity),
    money(lot.proceeds),
    money(lot.costBasis),
    money(lot.fees),
    money(lot.realizedGain),
    lot.gainLongPortion != null ? money(lot.gainLongPortion) : "",
    lot.gainShortPortion != null ? money(lot.gainShortPortion) : "",
    lot.washSaleStatus,
    lot.potentialDisallowedLoss != null ? money(lot.potentialDisallowedLoss) : "",
    lot.broker ?? "",
  ]));
  rows.push([]);
}

async function buildPdf(report: AnnualReport): Promise<Buffer> {
  const { execFile } = await import("child_process");
  const { promisify } = await import("util");
  const { mkdtemp, writeFile, readFile, rm } = await import("fs/promises");
  const { tmpdir } = await import("os");
  const { join } = await import("path");
  const dir = await mkdtemp(join(tmpdir(), "edgeflow-tax-"));
  const input = join(dir, "report.json");
  const output = join(dir, "report.pdf");
  try {
    await writeFile(input, JSON.stringify(report), "utf8");
    await promisify(execFile)(process.platform === "win32" ? "python" : "python3", [
      join(process.cwd(), "scripts", "generate-tax-pdf.py"),
      input,
      output,
    ]);
    return Buffer.from(await readFile(output));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function money(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
}

function percent(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}
