"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Download, Eye, Plus, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { InvoiceItem } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { exportToCsv, formatDate, formatJPY } from "@/lib/utils";
import { downloadInvoiceReceiptPdf } from "@/lib/pdf-receipt";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";

function InvoicesContent() {
  const searchParams = useSearchParams();
  const {
    locale,
    buildings,
    tenants,
    units,
    leaseAgreements,
    invoices,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addInvoice,
    updateInvoiceStatus,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<InvoiceItem | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<InvoiceItem | null>(null);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [mode, setMode] = useState<"With Lease" | "No Lease">("With Lease");
  const [leaseId, setLeaseId] = useState(leaseAgreements[0]?.id ?? "");
  const [buildingId, setBuildingId] = useState(defaultBuilding);
  const [tenantId, setTenantId] = useState(tenants[0]?.id ?? "");
  const [issueDate, setIssueDate] = useState("2026-12-19");
  const [dueDate, setDueDate] = useState("2026-12-31");
  const [periodStart, setPeriodStart] = useState("2027-01-01");
  const [periodEnd, setPeriodEnd] = useState("2027-01-31");
  const [lineItems, setLineItems] = useState<InvoiceItem["lineItems"]>([
    { type: "Rent", description: "Monthly Rent", amount: 295000 },
  ]);
  const [notes, setNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    if (searchParams.get("action") === "new") setModalOpen(true);
  }, [searchParams]);

  const scoped = filterByBuilding(invoices);
  const filtered = useMemo(
    () =>
      scoped.filter((inv) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.tenantName.toLowerCase().includes(q) ||
          inv.unitNumber.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || inv.status === statusFilter;
        return matchesQ && matchesStatus;
      }),
    [scoped, search, statusFilter]
  );

  const sumInv = (inv: InvoiceItem) => inv.lineItems.reduce((s, li) => s + li.amount, 0);
  const totalPaid = scoped.filter((i) => i.status === "Paid").reduce((s, i) => s + sumInv(i), 0);
  const totalOutstanding = scoped.filter((i) => ["Sent", "Pending", "Partially Paid"].includes(i.status)).reduce((s, i) => s + sumInv(i), 0);
  const totalOverdue = scoped.filter((i) => i.status === "Overdue").reduce((s, i) => s + sumInv(i), 0);
  const draftTotal = lineItems.reduce((s, li) => s + Number(li.amount || 0), 0);

  const handleCreate = (status: InvoiceItem["status"]) => {
    if (lineItems.length === 0 || draftTotal <= 0) {
      return toast.error("Add at least one line item with amount > ¥0");
    }
    if (mode === "With Lease") {
      const lease = leaseAgreements.find((l) => l.id === leaseId);
      if (!lease) return toast.error("Select an active lease or switch to No Lease mode");
      const tn = tenants.find((t) => t.id === lease.tenantId);
      const un = units.find((u) => u.id === lease.unitId);
      addInvoice({
        buildingId: lease.buildingId,
        tenantId: lease.tenantId,
        tenantName: tn?.name ?? "Resident",
        unitNumber: un?.unitNumber ?? "—",
        leaseId: lease.id,
        mode: "With Lease",
        issueDate,
        dueDate,
        periodStart,
        periodEnd,
        status,
        lineItems,
        notes,
        internalNotes,
      });
    } else {
      const tn = tenants.find((t) => t.id === tenantId);
      const un = units.find((u) => u.id === tn?.unitId);
      if (!tn) return toast.error("Select a tenant");
      addInvoice({
        buildingId,
        tenantId: tn.id,
        tenantName: tn.name,
        unitNumber: un?.unitNumber ?? "—",
        mode: "No Lease",
        issueDate,
        dueDate,
        periodStart,
        periodEnd,
        status,
        lineItems,
        notes,
        internalNotes,
      });
    }
    toast.success(`Invoice ${status === "Draft" ? "saved as draft" : "issued"}`);
    setModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Finance & Documents" }, { label: "Invoices & Payments" }]}
        title="Invoices & Payments"
        description="Manage lease and ad-hoc invoices, payment collection, and billing periods in JPY"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                exportToCsv(
                  "sora-invoices.csv",
                  filtered.map((i) => ({
                    Invoice: i.invoiceNumber,
                    Tenant: i.tenantName,
                    Unit: i.unitNumber,
                    Status: i.status,
                    DueDate: i.dueDate,
                    TotalJPY: sumInv(i),
                  }))
                );
                toast.success("Exported invoices CSV");
              }}
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> New Invoice
            </Button>
          </>
        }
      />

      {/* Consistent layout: KPI Strip ALWAYS above Filter Toolbar */}
      <KpiStrip
        items={[
          { label: "Total Invoices", value: scoped.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Paid This Month", value: formatJPY(totalPaid), tone: "success", active: statusFilter === "Paid", onClick: () => setStatusFilter("Paid") },
          { label: "Outstanding", value: formatJPY(totalOutstanding), tone: "warning", active: statusFilter === "Sent", onClick: () => setStatusFilter("Sent") },
          { label: "Overdue", value: formatJPY(totalOverdue), tone: totalOverdue > 0 ? "danger" : "success", active: statusFilter === "Overdue", onClick: () => setStatusFilter("Overdue") },
          { label: "Stripe Gateway", value: "Connected", tone: "info" },
        ]}
      />

      <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search invoice #, tenant, or unit...">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
          <option value="All">All Statuses</option>
          {["Draft", "Pending", "Sent", "Partially Paid", "Paid", "Overdue", "Cancelled"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-8 w-8" />}
          title="No invoices found"
          action={<Button variant="primary" onClick={() => setModalOpen(true)}>Create Invoice</Button>}
        />
      ) : (
        <>
          {/* Mobile Invoice Cards (< md — zero table clipping!) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((inv) => (
              <Card key={inv.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-[var(--fg-subtle)]">{inv.invoiceNumber}</div>
                    <div className="text-base font-semibold text-[var(--fg)] truncate">{inv.tenantName}</div>
                    <div className="text-[13px] text-[var(--fg-muted)]">
                      {getBuildingName(inv.buildingId)} · Unit {inv.unitNumber}
                    </div>
                  </div>
                  <StatusBadge status={inv.status} className="shrink-0" />
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-subtle)]/50 px-3.5 py-2.5 text-sm">
                  <div>
                    <div className="text-xs text-[var(--fg-subtle)]">Due {formatDate(inv.dueDate, locale)}</div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--fg)]">{formatJPY(sumInv(inv))}</div>
                  </div>
                  <Badge>{inv.mode}</Badge>
                </div>
                {inv.status !== "Paid" && inv.status !== "Cancelled" ? (
                  <Button
                    size="xs"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setPayTarget(inv)}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300" /> Mark Paid
                  </Button>
                ) : (
                  <Button
                    size="xs"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setReceiptTarget(inv)}
                  >
                    <Eye className="h-4 w-4" /> View Receipt
                  </Button>
                )}
              </Card>
            ))}
          </div>

          {/* Desktop Table (md+) */}
          <Card className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Tenant & Unit</th>
                  <th className="px-5 py-3.5">Mode</th>
                  <th className="px-5 py-3.5">Issue / Due</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-5 py-3.5 font-mono text-[13px] font-medium whitespace-nowrap">{inv.invoiceNumber}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium">{inv.tenantName}</div>
                      <div className="text-[13px] text-[var(--fg-subtle)]">{getBuildingName(inv.buildingId)} · Unit {inv.unitNumber}</div>
                    </td>
                    <td className="px-5 py-3.5"><Badge>{inv.mode}</Badge></td>
                    <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">
                      {formatDate(inv.issueDate, locale)} → {formatDate(inv.dueDate, locale)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums">{formatJPY(sumInv(inv))}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={inv.status} /></td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {inv.status !== "Paid" && inv.status !== "Cancelled" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              downloadInvoiceReceiptPdf(inv, getBuildingName(inv.buildingId));
                              toast.success(`Downloaded SORA-${inv.invoiceNumber}.pdf`);
                            }}
                          >
                            <Download className="h-4 w-4" /> PDF
                          </Button>
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => setPayTarget(inv)}
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300" /> Mark Paid
                          </Button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              downloadInvoiceReceiptPdf(inv, getBuildingName(inv.buildingId));
                              toast.success(`Downloaded SORA-${inv.invoiceNumber}.pdf`);
                            }}
                          >
                            <Download className="h-4 w-4" /> PDF
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => setReceiptTarget(inv)}
                          >
                            <Eye className="h-4 w-4" /> Receipt
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {/* Confirm Mark Paid */}
      <ConfirmDialog
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Confirm Payment Received"
        description={
          payTarget
            ? `Mark invoice ${payTarget.invoiceNumber} for ${payTarget.tenantName} (${formatJPY(sumInv(payTarget))}) as Paid?`
            : ""
        }
        confirmLabel="Mark as Paid"
        onConfirm={async () => {
          if (!payTarget) return;
          const ok = await updateInvoiceStatus(payTarget.id, "Paid");
          if (ok) toast.success(`Marked ${payTarget.invoiceNumber} as Paid`);
        }}
      />

      {/* View Invoice / Receipt Detail */}
      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title={receiptTarget ? `Invoice ${receiptTarget.invoiceNumber}` : "Invoice Receipt"}
        subtitle={
          receiptTarget
            ? `${receiptTarget.tenantName} · Unit ${receiptTarget.unitNumber} · ${getBuildingName(receiptTarget.buildingId)}`
            : undefined
        }
        maxWidth="max-w-md"
        compactMobile
        footer={
          <div className="flex items-center gap-2">
            {receiptTarget && (
              <Button
                variant="outline"
                onClick={() => {
                  downloadInvoiceReceiptPdf(receiptTarget, getBuildingName(receiptTarget.buildingId));
                  toast.success(`Downloaded SORA-${receiptTarget.invoiceNumber}.pdf`);
                }}
              >
                <Download className="h-4 w-4" /> Download PDF
              </Button>
            )}
            <Button variant="primary" onClick={() => setReceiptTarget(null)}>
              Close
            </Button>
          </div>
        }
      >
        {receiptTarget && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--fg-muted)]">Status</span>
              <StatusBadge status={receiptTarget.status} />
            </div>
            <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/50 px-4 py-1 text-sm">
              {receiptTarget.lineItems.map((li, i) => (
                <div key={i} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-medium text-[var(--fg)]">{li.description}</div>
                    <div className="text-xs text-[var(--fg-subtle)]">{li.type}</div>
                  </div>
                  <span className="font-semibold tabular-nums">{formatJPY(li.amount)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums text-[var(--accent)]">{formatJPY(sumInv(receiptTarget))}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* New Invoice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Invoice"
        subtitle="Switch cleanly between Lease-linked billing and manual Ad-Hoc invoices"
        maxWidth="max-w-2xl"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2 w-full">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="outline" onClick={() => handleCreate("Draft")}>Save Draft</Button>
            <Button variant="primary" onClick={() => handleCreate("Sent")}>Issue & Send</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
            {(["With Lease", "No Lease"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  mode === m
                    ? "bg-[var(--surface)] text-[var(--fg)] shadow-xs"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {mode === "With Lease" ? (
            leaseAgreements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 p-3 text-sm flex items-center justify-between">
                <span>No active leases found. Switch to No Lease mode for manual billing.</span>
                <Button size="xs" variant="secondary" onClick={() => setMode("No Lease")}>Use No Lease</Button>
              </div>
            ) : (
              <FieldLabel label="Active Lease" required>
                <Select
                  value={leaseId}
                  onChange={(e) => {
                    setLeaseId(e.target.value);
                    const found = leaseAgreements.find((l) => l.id === e.target.value);
                    if (found) {
                      setLineItems([{ type: "Rent", description: `Monthly Rent (${found.leaseNumber})`, amount: found.monthlyRent }]);
                    }
                  }}
                >
                  {leaseAgreements.map((l) => {
                    const tn = tenants.find((t) => t.id === l.tenantId);
                    const un = units.find((u) => u.id === l.unitId);
                    return (
                      <option key={l.id} value={l.id}>
                        {l.leaseNumber} · {tn?.name} (Unit {un?.unitNumber}) · {formatJPY(l.monthlyRent)}/mo
                      </option>
                    );
                  })}
                </Select>
              </FieldLabel>
            )
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FieldLabel label="Building" required>
                <Select
                  value={buildingId}
                  onChange={(e) => {
                    setBuildingId(e.target.value);
                    setTenantId(tenants.find((t) => t.buildingId === e.target.value)?.id ?? "");
                  }}
                >
                  {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </FieldLabel>
              <FieldLabel label="Tenant" required>
                <Select value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
                  {tenants.filter((t) => t.buildingId === buildingId).map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>
              </FieldLabel>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FieldLabel label="Issue Date" required><Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} /></FieldLabel>
            <FieldLabel label="Due Date" required><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></FieldLabel>
            <FieldLabel label="Period Start" required><Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} /></FieldLabel>
            <FieldLabel label="Period End" required><Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} /></FieldLabel>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Line Items *</span>
              <Button type="button" size="xs" variant="outline" onClick={() => setLineItems((prev) => [...prev, { type: "Fee", description: "", amount: 0 }])}>
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </div>
            {lineItems.map((li, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
                <Select
                  className="sm:col-span-3"
                  value={li.type}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx] = { ...li, type: e.target.value as InvoiceItem["lineItems"][number]["type"] };
                    setLineItems(next);
                  }}
                >
                  {["Rent", "Tax", "Fee", "Deposit", "Adjustment", "Other"].map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
                <Input
                  className="sm:col-span-5"
                  placeholder="Item description"
                  value={li.description}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx] = { ...li, description: e.target.value };
                    setLineItems(next);
                  }}
                />
                <Input
                  className="sm:col-span-3"
                  type="number"
                  min={0}
                  value={li.amount}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx] = { ...li, amount: Number(e.target.value) };
                    setLineItems(next);
                  }}
                />
                <Button type="button" size="xs" variant="ghost" onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))}
            <div className="flex justify-between rounded-xl bg-[var(--surface-subtle)] px-3 py-3 text-sm font-semibold">
              <span>Invoice Total</span>
              <span className="tabular-nums">{formatJPY(draftTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldLabel label="Notes (Visible to Tenant)">
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Internal Notes">
              <Textarea rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
            </FieldLabel>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--fg-subtle)]">Loading invoices...</div>}>
      <InvoicesContent />
    </Suspense>
  );
}
