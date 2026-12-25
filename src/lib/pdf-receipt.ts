"use client";

import { jsPDF } from "jspdf";
import type { InvoiceItem } from "./mock-data";

function formatYenPlain(amount: number): string {
  return `JPY ${Math.round(amount).toLocaleString("en-US")}`;
}

export function downloadInvoiceReceiptPdf(invoice: InvoiceItem, buildingName: string): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  const total = invoice.lineItems.reduce((sum, li) => sum + li.amount, 0);
  const isPaid = invoice.status === "Paid";

  // Top M3 brand header band
  doc.setFillColor(11, 87, 208); // #0B57D0
  doc.rect(0, 0, pageWidth, 108, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("SORA BMS", margin, 50);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Luxury Property & Building Operations · Tokyo, Japan", margin, 68);
  doc.text(isPaid ? "OFFICIAL PAYMENT RECEIPT" : "OFFICIAL TAX INVOICE", margin, 86);

  // Invoice number & status pill on top right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(invoice.invoiceNumber, pageWidth - margin, 50, { align: "right" });

  doc.setFillColor(isPaid ? 20 : 217, isPaid ? 108 : 119, isPaid ? 46 : 6);
  doc.roundedRect(pageWidth - margin - 88, 62, 88, 24, 12, 12, "F");
  doc.setFontSize(10);
  doc.text(invoice.status.toUpperCase(), pageWidth - margin - 44, 78, { align: "center" });

  // Meta grid
  let y = 140;
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILLED TO", margin, y);
  doc.text("BILLING DETAILS", pageWidth / 2 + 12, y);

  y += 18;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(invoice.tenantName, margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`${buildingName}`, margin, y + 16);
  doc.text(`Unit ${invoice.unitNumber}`, margin, y + 32);
  doc.text(`Mode: ${invoice.mode}`, margin, y + 48);

  const rx = pageWidth / 2 + 12;
  doc.text(`Issue Date: ${invoice.issueDate}`, rx, y);
  doc.text(`Due Date: ${invoice.dueDate}`, rx, y + 16);
  doc.text(`Billing Period: ${invoice.periodStart} to ${invoice.periodEnd}`, rx, y + 32);
  doc.text(`Currency: Japanese Yen (JPY)`, rx, y + 48);

  // Divider
  y += 76;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);

  // Line items table header
  y += 22;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y - 14, contentWidth, 26, 6, 6, "F");
  doc.setTextColor(71, 85, 105);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("DESCRIPTION", margin + 12, y + 2);
  doc.text("CATEGORY", margin + contentWidth * 0.62, y + 2);
  doc.text("AMOUNT", pageWidth - margin - 12, y + 2, { align: "right" });

  // Line items rows
  y += 28;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);

  invoice.lineItems.forEach((li) => {
    doc.setTextColor(15, 23, 42);
    doc.text(li.description, margin + 12, y);
    doc.setTextColor(100, 116, 139);
    doc.text(li.type, margin + contentWidth * 0.62, y);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(formatYenPlain(li.amount), pageWidth - margin - 12, y, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += 14;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
  });

  // Total summary box
  y += 8;
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(margin + contentWidth * 0.45, y - 12, contentWidth * 0.55, 42, 10, 10, "F");
  doc.setTextColor(30, 58, 138);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(isPaid ? "TOTAL PAID" : "TOTAL DUE", margin + contentWidth * 0.45 + 16, y + 13);
  doc.setFontSize(15);
  doc.text(formatYenPlain(total), pageWidth - margin - 16, y + 14, { align: "right" });

  // Notes if present
  if (invoice.notes) {
    y += 60;
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("NOTES", margin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(invoice.notes, contentWidth);
    doc.text(wrapped, margin, y + 16);
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 48;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 14, pageWidth - margin, footerY - 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated electronically by Sora BMS · ${new Date().toISOString().slice(0, 10)} · Valid without physical signature`,
    pageWidth / 2,
    footerY,
    { align: "center" }
  );

  doc.save(`SORA-${invoice.invoiceNumber}.pdf`);
}
