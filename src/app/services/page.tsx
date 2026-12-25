"use client";

import React, { useEffect, useMemo, useState } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ConciergeBell, Edit3, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { CatalogService, DEFAULT_OPERATING_HOURS } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";
import { OperatingHoursEditor } from "@/components/ui/operating-hours";

export default function ServiceCatalogPage() {
  const {
    buildings,
    services,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addService,
    updateService,
  } = useAppStore();

  const isMobile = useMediaQuery("(max-width:767px)");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("All");
  const [unitScopeFilter, setUnitScopeFilter] = useState("All Types");
  const [ownershipScopeFilter, setOwnershipScopeFilter] = useState("All Types");
  const [viewMode, setViewMode] = useState("list");
  useEffect(() => {
    if (isMobile) setViewMode("card");
  }, [isMobile]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogService | null>(null);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState<Omit<CatalogService, "id">>({
    buildingId: defaultBuilding,
    serviceKind: "Building Service",
    name: "",
    nameJa: "",
    description: "",
    category: "Concierge",
    providerType: "In-House",
    providerName: "",
    unitTypeScope: "All Types",
    ownershipTypeScope: "All Types",
    billingType: "Recurring",
    billingFrequency: "Monthly",
    amount: 10000,
    mandatory: false,
    requiresApproval: true,
    cancellationPolicy: "End of Billing Period",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  });

  const scoped = filterByBuilding(services);
  const filtered = useMemo(
    () =>
      scoped.filter((s) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q);
        const matchesKind = kindFilter === "All" || s.serviceKind === kindFilter;
        const matchesUnitScope = unitScopeFilter === "All Types" || s.unitTypeScope === unitScopeFilter;
        const matchesOwnerScope = ownershipScopeFilter === "All Types" || s.ownershipTypeScope === ownershipScopeFilter;
        return matchesQ && matchesKind && matchesUnitScope && matchesOwnerScope;
      }),
    [scoped, search, kindFilter, unitScopeFilter, ownershipScopeFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      buildingId: defaultBuilding,
      serviceKind: "Building Service",
      name: "",
      nameJa: "",
      description: "",
      category: "Concierge",
      providerType: "In-House",
      providerName: "",
      unitTypeScope: "All Types",
      ownershipTypeScope: "All Types",
      billingType: "Recurring",
      billingFrequency: "Monthly",
      amount: 10000,
      mandatory: false,
      requiresApproval: true,
      cancellationPolicy: "End of Billing Period",
      status: "Active",
      operatingHours: DEFAULT_OPERATING_HOURS,
    });
    setWizardOpen(true);
  };

  const openEdit = (s: CatalogService) => {
    setEditing(s);
    const { id: _id, ...rest } = s;
    setForm(rest);
    setWizardOpen(true);
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      {/* + Add Service ALWAYS enabled even in All Buildings mode (select building inside Step 1) */}
      <PageHeader
        breadcrumbs={[{ label: "Amenities & Catalog" }, { label: "Service Catalog" }]}
        title="Service Catalog (Building & Concierge)"
        description="Manage building and concierge services, pricing rules, and operating hours"
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Service
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Services", value: scoped.length, active: kindFilter === "All", onClick: () => setKindFilter("All") },
          { label: "Building Services", value: scoped.filter((s) => s.serviceKind === "Building Service").length, active: kindFilter === "Building Service", onClick: () => setKindFilter("Building Service") },
          { label: "Concierge Services", value: scoped.filter((s) => s.serviceKind === "Concierge Service").length, tone: "accent", active: kindFilter === "Concierge Service", onClick: () => setKindFilter("Concierge Service") },
          { label: "Mandatory", value: scoped.filter((s) => s.mandatory).length, tone: "info" },
          { label: "Active", value: scoped.filter((s) => s.status === "Active").length, tone: "success" },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search services by name, category, or description..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      >
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="w-44">
          <option value="All">All Service Kinds</option>
          <option value="Building Service">Building Service</option>
          <option value="Concierge Service">Concierge Service</option>
        </Select>
        {/* Fixed leaked i18n keys buildingServices.unitTypeScopes.allTypes */}
        <Select value={unitScopeFilter} onChange={(e) => setUnitScopeFilter(e.target.value)} className="w-48">
          <option value="All Types">All Unit Types</option>
          <option value="Residential">Residential</option>
          <option value="Office">Office</option>
          <option value="Retail">Retail</option>
        </Select>
        <Select value={ownershipScopeFilter} onChange={(e) => setOwnershipScopeFilter(e.target.value)} className="w-48">
          <option value="All Types">All Ownership</option>
          <option value="Owned">Owned</option>
          <option value="Rented">Rented</option>
        </Select>
      </FilterToolbar>

      {viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Kind</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Billing</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Scope</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)]">{getBuildingName(s.buildingId)}{s.nameJa ? ` · ${s.nameJa}` : ""}</div>
                  </td>
                  <td className="px-5 py-3.5"><Badge tone={s.serviceKind === "Concierge Service" ? "accent" : "neutral"}>{s.serviceKind}</Badge></td>
                  <td className="px-5 py-3.5">{s.category}</td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">
                    {s.billingType}{s.billingType === "Recurring" && s.billingFrequency ? ` (${s.billingFrequency})` : ""}
                  </td>
                  <td className="px-5 py-3.5 font-semibold tabular-nums">
                    {s.billingType === "Free" ? "Free" : formatJPY(s.amount)}
                  </td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{s.unitTypeScope} · {s.ownershipTypeScope}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={s.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <Button size="xs" variant="secondary" onClick={() => openEdit(s)}>
                      <Edit3 className="h-4 w-4" /> Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Clean service icon — fixes giant `$` mismatch on JPY cards */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <ConciergeBell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{s.name}</div>
                      <div className="truncate text-[13px] text-[var(--fg-subtle)]">{getBuildingName(s.buildingId)}</div>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-[var(--fg-muted)]">{s.description}</p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  <Badge tone={s.serviceKind === "Concierge Service" ? "accent" : "neutral"}>{s.serviceKind}</Badge>
                  <Badge>{s.category}</Badge>
                  {s.mandatory && <Badge tone="info">Mandatory</Badge>}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                <span className="text-sm font-semibold tabular-nums">
                  {s.billingType === "Free" ? "Free" : formatJPY(s.amount)}
                  {s.billingType === "Recurring" && s.billingFrequency ? <span className="font-normal text-[var(--fg-subtle)]"> / {s.billingFrequency}</span> : null}
                </span>
                <Button size="xs" variant="secondary" onClick={() => openEdit(s)}>Edit</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Consolidated 4-Step Service Wizard (single source of truth for Approval Policy, clean labels, no Coming Soon stub) */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        mode={editing ? "edit" : "create"}
        title={editing ? `Edit Service — ${editing.name}` : "Add Service to Catalog"}
        subtitle="4-step unified builder for Building & Concierge services"
        submitLabel={editing ? "Save Service" : "Create Service"}
        onSubmit={() => {
          if (editing) {
            updateService({ ...form, id: editing.id });
            toast.success(`Updated "${form.name}"`);
          } else {
            addService(form);
            toast.success(`Added "${form.name}" to Service Catalog`);
          }
          setWizardOpen(false);
        }}
        steps={[
          {
            id: "basic",
            title: "Basic, Bilingual & Scope",
            validate: () => {
              if (!form.buildingId || !form.name.trim()) {
                toast.error("Building and Service Name are required");
                return false;
              }
              return true;
            },
          },
          { id: "pricing", title: "Pricing & Provider" },
          { id: "hours", title: "Hours & Policies" },
          { id: "media", title: "Media" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building" required>
                    <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
                      {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Service Kind" required>
                    <Select value={form.serviceKind} onChange={(e) => setForm((f) => ({ ...f, serviceKind: e.target.value as CatalogService["serviceKind"] }))}>
                      <option value="Building Service">Building Service</option>
                      <option value="Concierge Service">Concierge Service</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Service Name (English)" required>
                    <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Underground EV Parking" />
                  </FieldLabel>
                  <FieldLabel label="Service Name (日本語)">
                    <Input value={form.nameJa ?? ""} onChange={(e) => setForm((f) => ({ ...f, nameJa: e.target.value }))} placeholder="例: 地下EV駐車場" />
                  </FieldLabel>
                  <FieldLabel label="Unit Type Scope" required>
                    <Select value={form.unitTypeScope} onChange={(e) => setForm((f) => ({ ...f, unitTypeScope: e.target.value as CatalogService["unitTypeScope"] }))}>
                      {["All Types", "Residential", "Office", "Retail", "Shop", "Warehouse"].map((u) => <option key={u} value={u}>{u}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Ownership Scope" required>
                    <Select value={form.ownershipTypeScope} onChange={(e) => setForm((f) => ({ ...f, ownershipTypeScope: e.target.value as CatalogService["ownershipTypeScope"] }))}>
                      {["All Types", "Owned", "Rented"].map((o) => <option key={o} value={o}>{o}</option>)}
                    </Select>
                  </FieldLabel>
                </div>
                <FieldLabel label="Description">
                  <Textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Describe what this service includes for residents..." />
                </FieldLabel>
                <Checkbox checked={form.mandatory} onChange={(v) => setForm((f) => ({ ...f, mandatory: v }))} label="Mandatory building service" />
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Category" required>
                  <Select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as CatalogService["category"] }))}>
                    {["Concierge", "Housekeeping", "Parking", "Storage", "Utility", "Amenity", "Maintenance", "Delivery", "Laundry", "Transportation", "Wellness", "Pet Care", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Provider Type">
                  <Select value={form.providerType} onChange={(e) => setForm((f) => ({ ...f, providerType: e.target.value as CatalogService["providerType"] }))}>
                    <option value="In-House">In-House</option>
                    <option value="Third Party">Third Party</option>
                    <option value="Mixed">Mixed</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Billing Type" required>
                  <Select value={form.billingType} onChange={(e) => setForm((f) => ({ ...f, billingType: e.target.value as CatalogService["billingType"] }))}>
                    <option value="Recurring">Recurring</option>
                    <option value="One-Time">One-Time</option>
                    <option value="Hourly Rate">Hourly Rate</option>
                    <option value="Per Item">Per Item</option>
                    <option value="Free">Free</option>
                  </Select>
                </FieldLabel>
                {form.billingType === "Recurring" && (
                  <FieldLabel label="Billing Frequency" required>
                    <Select value={form.billingFrequency ?? "Monthly"} onChange={(e) => setForm((f) => ({ ...f, billingFrequency: e.target.value as CatalogService["billingFrequency"] }))}>
                      {["Daily", "Weekly", "Monthly", "Quarterly", "Semi-Annually", "Annually"].map((fr) => <option key={fr} value={fr}>{fr}</option>)}
                    </Select>
                  </FieldLabel>
                )}
                {form.billingType !== "Free" && (
                  <FieldLabel label="Amount (¥)" required>
                    <Input type="number" min={0} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))} />
                  </FieldLabel>
                )}
                <FieldLabel label="Provider Name">
                  <Input value={form.providerName ?? ""} onChange={(e) => setForm((f) => ({ ...f, providerName: e.target.value }))} placeholder="Optional vendor name" />
                </FieldLabel>
              </div>
            );
          }
          if (step === 2) {
            return (
              <div className="space-y-4">
                <OperatingHoursEditor
                  value={form.operatingHours}
                  onChange={(operatingHours) => setForm((f) => ({ ...f, operatingHours }))}
                />
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/30 p-3 space-y-2.5">
                  <div className="text-sm font-semibold">Approval & Cancellation Policy</div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FieldLabel label="Request Approval">
                      <Select value={form.requiresApproval ? "manual" : "auto"} onChange={(e) => setForm((f) => ({ ...f, requiresApproval: e.target.value === "manual" }))}>
                        <option value="manual">Requires Admin Approval</option>
                        <option value="auto">Auto Approve</option>
                      </Select>
                    </FieldLabel>
                    <FieldLabel label="Cancellation Policy">
                      <Select value={form.cancellationPolicy} onChange={(e) => setForm((f) => ({ ...f, cancellationPolicy: e.target.value as CatalogService["cancellationPolicy"] }))}>
                        <option value="End of Billing Period">End of Billing Period</option>
                        <option value="Immediate Cancellation">Immediate Cancellation</option>
                      </Select>
                    </FieldLabel>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="flex items-center justify-between rounded-2xl border border-dashed border-[var(--border-strong)] p-5">
              <div className="flex items-center gap-2 text-sm">
                <Upload className="h-4 w-4 text-[var(--fg-subtle)]" />
                <span>Service Cover & Gallery Photos (PNG, JPG, WebP)</span>
              </div>
              <Button type="button" size="xs" variant="secondary" onClick={() => toast.info("Photo upload simulated")}>
                Select Photos
              </Button>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
