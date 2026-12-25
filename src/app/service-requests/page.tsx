"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { ServiceRequestItem } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FieldLabel,
  FilterToolbar,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

export default function ServiceRequestsPage() {
  const {
    locale,
    buildings,
    services,
    tenants,
    units,
    serviceRequests,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addServiceRequest,
    updateServiceRequestStatus,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [kindFilter, setKindFilter] = useState("All");
  const [wizardOpen, setWizardOpen] = useState(false);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState({
    buildingId: defaultBuilding,
    serviceId: services[0]?.id ?? "",
    tenantId: tenants[0]?.id ?? "",
    requestType: "Activation" as ServiceRequestItem["requestType"],
    quantity: 1,
    notes: "",
  });

  const scoped = filterByBuilding(serviceRequests);
  const filtered = useMemo(
    () =>
      scoped.filter((r) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          r.code.toLowerCase().includes(q) ||
          r.serviceName.toLowerCase().includes(q) ||
          r.tenantName.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || r.status === statusFilter;
        const matchesKind = kindFilter === "All" || r.serviceKind === kindFilter;
        return matchesQ && matchesStatus && matchesKind;
      }),
    [scoped, search, statusFilter, kindFilter]
  );

  const buildingServices = services.filter((s) => s.buildingId === form.buildingId);
  const selectedService = buildingServices.find((s) => s.id === form.serviceId);
  const eligibleTenants = tenants.filter((t) => t.buildingId === form.buildingId);
  const selectedTenant = eligibleTenants.find((t) => t.id === form.tenantId);

  const formatPeriod = (s: typeof selectedService) => {
    if (!s) return "";
    if (s.billingType === "Free") return "Free";
    if (s.billingType === "Recurring" && s.billingFrequency) {
      const unitMap: Record<string, string> = {
        Daily: "day",
        Weekly: "week",
        Monthly: "month",
        Quarterly: "quarter",
        "Semi-Annually": "6 months",
        Annually: "year",
      };
      return `${formatJPY(s.amount)} / ${unitMap[s.billingFrequency] ?? s.billingFrequency}`;
    }
    return `${formatJPY(s.amount)} (${s.billingType})`;
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Operations & Maintenance" }, { label: "Service Requests" }]}
        title="Service Requests & Orders"
        description="Unified resident fulfillment queue replacing duplicated Operations Orders & Concierge tabs"
        actions={
          <Button variant="primary" onClick={() => setWizardOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Request
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Requests", value: scoped.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Pending", value: scoped.filter((r) => r.status === "Pending").length, tone: "warning", active: statusFilter === "Pending", onClick: () => setStatusFilter("Pending") },
          { label: "Approved / Scheduled", value: scoped.filter((r) => ["Approved", "Scheduled"].includes(r.status)).length, tone: "info" },
          { label: "In Progress", value: scoped.filter((r) => r.status === "In Progress").length, tone: "warning" },
          { label: "Completed", value: scoped.filter((r) => r.status === "Completed").length, tone: "success", active: statusFilter === "Completed", onClick: () => setStatusFilter("Completed") },
        ]}
      />

      <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search code, tenant, or service...">
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="w-44">
          <option value="All">All Service Types</option>
          <option value="Building Service">Building Service</option>
          <option value="Concierge Service">Concierge Service</option>
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="All">All Statuses</option>
          {["Pending", "Approved", "Scheduled", "In Progress", "Completed", "Cancelled"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-8 w-8" />}
          title="No service requests found"
          action={<Button variant="primary" onClick={() => setWizardOpen(true)}>Create Request</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Resident</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5 font-mono text-[13px]">{r.code}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{r.serviceName}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)]">{r.serviceKind} · {getBuildingName(r.buildingId)}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{r.tenantName}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)]">Unit {r.unitNumber}</div>
                  </td>
                  <td className="px-5 py-3.5"><Badge>{r.requestType}</Badge></td>
                  <td className="px-5 py-3.5 font-semibold tabular-nums">{formatJPY(r.totalAmount)}</td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{formatDate(r.createdAt, locale)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <Select
                      value={r.status}
                      onChange={(e) => {
                        updateServiceRequestStatus(r.id, e.target.value as ServiceRequestItem["status"]);
                        toast.success(`Updated ${r.code} to ${e.target.value}`);
                      }}
                      className="w-40 ml-auto"
                    >
                      {["Pending", "Approved", "Scheduled", "In Progress", "Completed", "Cancelled"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* 3-Step Create Service Request Wizard (Zero dead-ends, fixed grammar) */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Create Service Request"
        subtitle="Unified 3-step order & activation flow for Building and Concierge services"
        submitLabel="Create Request"
        onSubmit={() => {
          if (!selectedService || !selectedTenant) return;
          const unit = units.find((u) => u.id === selectedTenant.unitId);
          addServiceRequest({
            buildingId: form.buildingId,
            serviceId: selectedService.id,
            serviceName: selectedService.name,
            serviceKind: selectedService.serviceKind,
            tenantId: selectedTenant.id,
            tenantName: selectedTenant.name,
            unitNumber: unit?.unitNumber ?? "—",
            requestType: form.requestType,
            quantity: form.quantity,
            unitPrice: selectedService.amount,
            totalAmount: selectedService.amount * form.quantity,
            status: selectedService.requiresApproval ? "Pending" : "Approved",
            notes: form.notes || undefined,
          });
          toast.success(`Created request for ${selectedService.name}`);
          setWizardOpen(false);
        }}
        steps={[
          {
            id: "service",
            title: "Building & Service",
            validate: () => {
              if (!selectedService) {
                toast.error("Please select an available service first");
                return false;
              }
              return true;
            },
          },
          {
            id: "tenant",
            title: "Select Tenant",
            validate: () => {
              if (!selectedTenant) {
                toast.error("Please select an eligible tenant");
                return false;
              }
              return true;
            },
          },
          { id: "summary", title: "Details & Summary" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3">
                <FieldLabel label="Building" required>
                  <Select
                    value={form.buildingId}
                    onChange={(e) => {
                      const nextBld = e.target.value;
                      const firstSrv = services.find((s) => s.buildingId === nextBld)?.id ?? "";
                      const firstTen = tenants.find((t) => t.buildingId === nextBld)?.id ?? "";
                      setForm((f) => ({ ...f, buildingId: nextBld, serviceId: firstSrv, tenantId: firstTen }));
                    }}
                  >
                    {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </Select>
                </FieldLabel>

                {buildingServices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/10 p-5 text-sm space-y-2">
                    <div className="font-medium text-amber-800 dark:text-amber-300">No services configured for this building yet</div>
                    <p className="text-[var(--fg-muted)]">Add a building or concierge service in the Service Catalog to place requests.</p>
                    <Link href="/services"><Button size="xs" variant="primary">Open Service Catalog</Button></Link>
                  </div>
                ) : (
                  <FieldLabel label="Service" required>
                    <Select value={form.serviceId} onChange={(e) => setForm((f) => ({ ...f, serviceId: e.target.value }))}>
                      {buildingServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.serviceKind} · {formatPeriod(s)}
                        </option>
                      ))}
                    </Select>
                  </FieldLabel>
                )}

                {selectedService && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{selectedService.name}</span>
                      <span className="font-semibold tabular-nums text-[var(--accent)]">{formatPeriod(selectedService)}</span>
                    </div>
                    <p className="text-[13px] text-[var(--fg-muted)]">{selectedService.description}</p>
                  </div>
                )}
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="space-y-3">
                <div className="text-sm text-[var(--fg-muted)]">
                  {eligibleTenants.length} eligible tenant(s) in {getBuildingName(form.buildingId)}
                </div>
                <FieldLabel label="Select Tenant" required>
                  <Select value={form.tenantId} onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}>
                    {eligibleTenants.map((t) => {
                      const u = units.find((x) => x.id === t.unitId);
                      return (
                        <option key={t.id} value={t.id}>
                          {t.name} · Unit {u?.unitNumber ?? "—"} · {t.email}
                        </option>
                      );
                    })}
                  </Select>
                </FieldLabel>
              </div>
            );
          }
          return (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 text-sm">
                <div><span className="text-sm uppercase text-[var(--fg-subtle)]">Building</span><div className="font-medium">{getBuildingName(form.buildingId)}</div></div>
                <div><span className="text-sm uppercase text-[var(--fg-subtle)]">Service</span><div className="font-medium">{selectedService?.name}</div></div>
                <div><span className="text-sm uppercase text-[var(--fg-subtle)]">Tenant</span><div className="font-medium">{selectedTenant?.name}</div></div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Request Type" required>
                  <Select value={form.requestType} onChange={(e) => setForm((f) => ({ ...f, requestType: e.target.value as ServiceRequestItem["requestType"] }))}>
                    <option value="Activation">Activation</option>
                    <option value="On-Demand">On-Demand</option>
                    <option value="Cancellation">Cancellation</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Quantity" required>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="xs" variant="outline" onClick={() => setForm((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))}><Minus className="h-4 w-4" /></Button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">{form.quantity}</span>
                    <Button type="button" size="xs" variant="outline" onClick={() => setForm((f) => ({ ...f, quantity: f.quantity + 1 }))}><Plus className="h-4 w-4" /></Button>
                  </div>
                </FieldLabel>
              </div>
              <FieldLabel label="Notes (Optional)">
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Special instructions..." />
              </FieldLabel>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-5 py-3.5 text-sm">
                <span className="text-[var(--fg-muted)]">Total Amount ({form.quantity} × {formatJPY(selectedService?.amount ?? 0)})</span>
                <span className="text-sm font-semibold tabular-nums">{formatJPY((selectedService?.amount ?? 0) * form.quantity)}</span>
              </div>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
