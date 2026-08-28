#!/usr/bin/env python3
"""
EdgeFlow Tax Wallet - TW-5 PDF generator.

Usage:
  python scripts/generate-tax-pdf.py <input.json> <output.pdf>

Requires reportlab. The Next.js route catches failures and returns 501 when
the host does not have Python/reportlab configured.
"""

import json
import sys
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle


def usd(value):
    if value is None:
        return "-"
    if value < 0:
        return f"(${abs(value):,.2f})"
    return f"${value:,.2f}"


def pct(value):
    if value is None:
        return "-"
    return f"{value * 100:.2f}%"


def date_fmt(value):
    if not value:
        return "-"
    try:
        return datetime.fromisoformat(value[:10]).strftime("%b %d, %Y")
    except Exception:
        return value[:10]


def table(rows, widths):
    t = Table(rows, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F1117")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#2C2F45")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F8F9FF"), colors.white]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t


def lot_table(lots, page_width):
    rows = [["Closed", "Ticker", "Days", "Qty", "Proceeds", "Cost", "Gain/Loss", "WS"]]
    for lot in lots:
        rows.append([
            date_fmt(lot.get("closedAt")),
            lot.get("underlyingSymbol") or lot.get("ticker"),
            str(lot.get("holdingDays") or "-"),
            f"{lot.get('quantity', 0):g}",
            usd(lot.get("proceeds", 0)),
            usd(lot.get("costBasis", 0)),
            usd(lot.get("realizedGain", 0)),
            "Y" if lot.get("washSaleStatus") in ("FLAGGED", "CONFIRMED") else "",
        ])
    return table(rows, [page_width * n for n in [0.13, 0.14, 0.08, 0.08, 0.16, 0.16, 0.17, 0.08]])


def build_pdf(report, output_path):
    styles = getSampleStyleSheet()
    title = ParagraphStyle("EdgeTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=18)
    subtitle = ParagraphStyle("EdgeSub", parent=styles["Normal"], fontSize=9, textColor=colors.HexColor("#8B8FA8"))
    section = ParagraphStyle("EdgeSection", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=11, spaceBefore=14, spaceAfter=6)
    note = ParagraphStyle("EdgeNote", parent=styles["Normal"], fontSize=7.5, textColor=colors.HexColor("#8B8FA8"), leading=10)

    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
    )
    page_width = letter[0] - 1.3 * inch
    story = []

    story.append(Paragraph("EdgeFlow Tax Wallet", title))
    story.append(Paragraph(
        f"Tax Year {report['taxYear']} | {report['filingStatus'].replace('_', ' ').title()} | Generated {date_fmt(report['generatedAt'])}",
        subtitle,
    ))
    story.append(Spacer(1, 12))

    if report.get("unresolvedTradeCount", 0) > 0:
        story.append(Paragraph(
            f"{report['unresolvedTradeCount']} unresolved trade(s) are excluded from totals. Review before filing.",
            note,
        ))
        story.append(Spacer(1, 8))

    s = report["summary"]
    story.append(Paragraph("Gain / Loss Summary", section))
    story.append(table([
        ["Category", "Amount"],
        ["Short-term net", usd(s["shortTermNetGain"])],
        ["Long-term net", usd(s["longTermNetGain"])],
        ["Section 1256 net", usd(s["section1256Net"])],
        ["Ordinary trading income", usd(s["ordinaryTradingIncome"])],
        ["Deferred wash-sale losses", usd(s["deferredWashSaleLosses"])],
        ["Total realized gain/loss", usd(s["totalRealizedGain"])],
    ], [page_width * 0.62, page_width * 0.38]))

    li = report["liability"]
    story.append(Paragraph("Estimated Tax Liability", section))
    story.append(table([
        ["Component", "Amount", "Rate"],
        ["Total federal tax", usd(li["totalFederalTax"]), pct(li["marginalFederalRate"]) + " marginal"],
        [f"State tax ({report.get('stateCode') or 'N/A'})", usd(li["stateTax"]), ""],
        ["Total estimated tax", usd(li["totalTax"]), pct(li["effectiveTotalRate"]) + " effective"],
        ["Already paid / reserved", usd(li["paidAndReservedToDate"]), ""],
        ["Remaining funding gap", usd(li["fundingGap"]), ""],
    ], [page_width * 0.5, page_width * 0.28, page_width * 0.22]))

    story.append(Paragraph("Quarterly Estimated Payments", section))
    rows = [["Quarter", "Due Date", "Projected", "Paid", "Status"]]
    for q in report["quarterlyPayments"]:
        rows.append([f"Q{q['quarter']}", date_fmt(q["dueDate"]), usd(q["projectedAmount"]), usd(q["paidAmount"]) if q["paidAmount"] is not None else "-", q["status"]])
    story.append(table(rows, [page_width * 0.12, page_width * 0.22, page_width * 0.22, page_width * 0.22, page_width * 0.22]))

    for name, lots in [
        ("Short-Term Trades", report["shortTermLots"]),
        ("Long-Term Trades", report["longTermLots"]),
        ("Section 1256 Contracts", report["section1256Lots"]),
        ("Ordinary Income", report["ordinaryIncomeLots"]),
    ]:
        if lots:
            story.append(Paragraph(name, section))
            story.append(lot_table(lots, page_width))

    if report["washSales"]:
        story.append(Paragraph("Wash Sales - CPA Review Required", section))
        rows = [["Closed", "Ticker", "Realized", "Disallowed", "Replacement"]]
        for w in report["washSales"]:
            rows.append([date_fmt(w["closedAt"]), w["ticker"], usd(w["realizedGain"]), usd(w["potentialDisallowedLoss"]), w.get("replacementTradeId") or "-"])
        story.append(table(rows, [page_width * 0.18, page_width * 0.16, page_width * 0.22, page_width * 0.22, page_width * 0.22]))

    story.append(Spacer(1, 14))
    story.append(Paragraph(report["estimateDisclaimer"], note))
    doc.build(story)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: generate-tax-pdf.py <input.json> <output.pdf>")
        sys.exit(1)
    with open(sys.argv[1], "r", encoding="utf-8") as f:
        payload = json.load(f)
    build_pdf(payload, sys.argv[2])
