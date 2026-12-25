"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, LogIn, LogOut, Plus, QrCode, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { VisitorPass } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from "@/components/ui/primitives";

export default function VisitorPassesPage() {
  const {
    buildings,
    tenants,
    units,
    visitorPasses,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addVisitorPass,
    updateVisitorPassStatus,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [open, setOpen] = useState(false);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState({
    buildingId: defaultBuilding,
    tenantId: tenants[0]?.id ?? "",
    visitorName: "",
    visitorPhone: "",
    purpose: "Personal Visit" as VisitorPass["purpose"],
    validFrom: "2026-12-19 14:00",
    validUntil: "2026-12-19 18:00",
  });

  const scoped = filterByBuilding(visitorPasses);
  const filtered = useMemo(
    () =>
      scoped.filter((v) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          v.visitorName.toLowerCase().includes(q) ||
          v.code.toLowerCase().includes(q) ||
          v.unitNumber.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || v.status === statusFilter;
        return matchesQ && matchesStatus;
      }),
    [scoped, search, statusFilter]
  );

  const handleCreate = () => {
    if (!form.visitorName.trim()) {
      toast.error("Visitor name is required");
      return;
    }
    const tenant = tenants.find((t) => t.id === form.tenantId);
    const unit = units.find((u) => u.id === tenant?.unitId);
    addVisitorPass({
      buildingId: form.buildingId,
      tenantId: form.tenantId,
      unitNumber: unit?.unitNumber ?? "101",
      visitorName: form.visitorName.trim(),
      visitorPhone: form.visitorPhone.trim() || "—",
      purpose: form.purpose,
      validFrom: form.validFrom,
      validUntil: form.validUntil,
      status: "Approved",
    });
    toast.success(`Issued visitor pass for ${form.visitorName}`);
    setOpen(false);
    setForm((f) => ({ ...f, visitorName: "", visitorPhone: "" }));
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Property & Residents" }, { label: "Visitor Passes" }]}
        title="Visitor Passes"
        description="Approve resident guest requests, issue lobby QR passes, and track check-in activity"
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Issue Visitor Pass
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Passes", value: scoped.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Pending Approval", value: scoped.filter((v) => v.status === "Pending Approval").length, tone: "warning", active: statusFilter === "Pending Approval", onClick: () => setStatusFilter("Pending Approval") },
          { label: "Approved", value: scoped.filter((v) => v.status === "Approved").length, tone: "info", active: statusFilter === "Approved", onClick: () => setStatusFilter("Approved") },
          { label: "Checked In", value: scoped.filter((v) => v.status === "Checked In").length, tone: "success", active: statusFilter === "Checked In", onClick: () => setStatusFilter("Checked In") },
          { label: "Checked Out", value: scoped.filter((v) => v.status === "Checked Out").length, active: statusFilter === "Checked Out", onClick: () => setStatusFilter("Checked Out") },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search visitor name, code, or unit..."
      >
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
          <option value="All">All Statuses</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Checked In">Checked In</option>
          <option value="Checked Out">Checked Out</option>
          <option value="Expired">Expired</option>
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-8 w-8" />}
          title="No visitor passes found"
          action={<Button variant="primary" onClick={() => setOpen(true)}>Issue Pass</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Pass Code</th>
                <th className="px-5 py-3.5">Visitor</th>
                <th className="px-5 py-3.5">Destination</th>
                <th className="px-5 py-3.5">Purpose</th>
                <th className="px-5 py-3.5">Valid Window</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Front-Desk Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((vp) => (
                <tr key={vp.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5 font-mono text-[13px] font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="h-4 w-4 text-[var(--accent)]" />
                      {vp.code}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{vp.visitorName}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)] tabular-nums">{vp.visitorPhone}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-medium tabular-nums">Unit {vp.unitNumber}</span>
                    <div className="text-[13px] text-[var(--fg-subtle)]">{getBuildingName(vp.buildingId)}</div>
                  </td>
                  <td className="px-5 py-3.5"><Badge>{vp.purpose}</Badge></td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">
                    {vp.validFrom} → {vp.validUntil}
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={vp.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      {vp.status === "Pending Approval" && (
                        <Button
                          size="xs"
                          variant="primary"
                          onClick={() => {
                            updateVisitorPassStatus(vp.id, "Approved");
                            toast.success(`Approved pass ${vp.code}`);
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve
                        </Button>
                      )}
                      {vp.status === "Approved" && (
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={() => {
                            updateVisitorPassStatus(vp.id, "Checked In");
                            toast.success(`${vp.visitorName} checked in`);
                          }}
                        >
                          <LogIn className="h-4 w-4" /> Check In
                        </Button>
                      )}
                      {vp.status === "Checked In" && (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            updateVisitorPassStatus(vp.id, "Checked Out");
                            toast.info(`${vp.visitorName} checked out`);
                          }}
                        >
                          <LogOut className="h-4 w-4" /> Check Out
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Issue Visitor Pass"
        subtitle="Generate a QR access pass for a resident guest or contractor"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate}>Issue Pass</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Building" required>
            <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="Host Tenant" required>
            <Select value={form.tenantId} onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}>
              {tenants.filter((t) => t.buildingId === form.buildingId).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="Visitor Name" required>
            <Input value={form.visitorName} onChange={(e) => setForm((f) => ({ ...f, visitorName: e.target.value }))} placeholder="e.g., Kenji Sato" />
          </FieldLabel>
          <FieldLabel label="Visitor Phone">
            <Input value={form.visitorPhone} onChange={(e) => setForm((f) => ({ ...f, visitorPhone: e.target.value }))} placeholder="+81 90-0000-0000" />
          </FieldLabel>
          <FieldLabel label="Purpose" required>
            <Select value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value as VisitorPass["purpose"] }))}>
              <option value="Personal Visit">Personal Visit</option>
              <option value="Delivery">Delivery</option>
              <option value="Contractor">Contractor</option>
              <option value="Family">Family</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Valid Window">
            <Input value={form.validFrom} onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))} />
          </FieldLabel>
        </div>
      </Modal>
    </div>
  );
}
