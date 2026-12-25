"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useMediaQuery from "@mui/material/useMediaQuery";
import { DoorOpen, Edit3, ExternalLink, Minus, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { UNIT_AMENITIES, Unit } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { compareUnitNumber, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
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

const RESIDENTIAL_TYPES: Unit["type"][] = ["Residential", "Apartment", "House", "Condo"];

export default function UnitsPage() {
  const {
    buildings,
    units,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addUnit,
    updateUnit,
  } = useAppStore();

  const isMobile = useMediaQuery("(max-width:767px)");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [ownershipFilter, setOwnershipFilter] = useState("All");
  const [viewMode, setViewMode] = useState("list");
  useEffect(() => {
    if (isMobile) setViewMode("card");
  }, [isMobile]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<Unit | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState<Omit<Unit, "id">>({
    buildingId: defaultBuilding,
    unitNumber: "",
    displayName: "",
    type: "Apartment",
    floor: 1,
    designation: "1LDK",
    sizeSqm: 55,
    status: "Available",
    ownershipType: "Rented",
    rentAmount: 240000,
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 1,
    amenities: ["Air Conditioning", "Internet"],
    notes: "",
  });

  const scopedUnits = useMemo(
    () =>
      filterByBuilding(units)
        .slice()
        .sort((a, b) => compareUnitNumber(a.unitNumber, b.unitNumber)),
    [units, selectedBuildingId]
  );

  const filtered = useMemo(
    () =>
      scopedUnits.filter((u) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          u.unitNumber.toLowerCase().includes(q) ||
          (u.displayName ?? "").toLowerCase().includes(q) ||
          u.designation.toLowerCase().includes(q) ||
          u.type.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || u.status === statusFilter;
        const matchesOwner = ownershipFilter === "All" || u.ownershipType === ownershipFilter;
        return matchesSearch && matchesStatus && matchesOwner;
      }),
    [scopedUnits, search, statusFilter, ownershipFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      buildingId: defaultBuilding,
      unitNumber: "",
      displayName: "",
      type: "Apartment",
      floor: 1,
      designation: "1LDK",
      sizeSqm: 55,
      status: "Available",
      ownershipType: "Rented",
      rentAmount: 240000,
      bedrooms: 1,
      bathrooms: 1,
      livingRooms: 1,
      amenities: ["Air Conditioning", "Internet"],
      notes: "",
    });
    setErrors({});
    setWizardOpen(true);
  };

  const openEdit = (u: Unit) => {
    setEditing(u);
    const { id: _id, ...rest } = u;
    setForm(rest);
    setErrors({});
    setWizardOpen(true);
  };

  const validateStep1 = () => {
    const next: Record<string, string> = {};
    if (!form.buildingId) next.buildingId = "Building is required";
    if (!form.unitNumber.trim()) next.unitNumber = "Unit number is required";
    if (!form.type) next.type = "Unit type is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = () => {
    if (editing) {
      updateUnit({ ...form, id: editing.id });
      toast.success(`Updated Unit ${form.unitNumber}`);
    } else {
      addUnit(form);
      toast.success(`Added Unit ${form.unitNumber}`);
    }
    setWizardOpen(false);
  };

  const isResidential = RESIDENTIAL_TYPES.includes(form.type);

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Property & Residents" }, { label: "Units" }]}
        title="Units"
        description="Naturally sorted unit inventory with direct creation and unit-level detail views"
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Unit
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Units", value: scopedUnits.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Occupied", value: scopedUnits.filter((u) => u.status === "Occupied").length, tone: "success", active: statusFilter === "Occupied", onClick: () => setStatusFilter("Occupied") },
          { label: "Available", value: scopedUnits.filter((u) => u.status === "Available").length, tone: "info", active: statusFilter === "Available", onClick: () => setStatusFilter("Available") },
          { label: "Reserved", value: scopedUnits.filter((u) => u.status === "Reserved").length, tone: "warning", active: statusFilter === "Reserved", onClick: () => setStatusFilter("Reserved") },
          { label: "Maintenance", value: scopedUnits.filter((u) => u.status === "Maintenance").length, tone: "danger", active: statusFilter === "Maintenance", onClick: () => setStatusFilter("Maintenance") },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search unit number, name, or type..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      >
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Occupied">Occupied</option>
            <option value="Reserved">Reserved</option>
            <option value="Maintenance">Maintenance</option>
          </Select>
          <Select value={ownershipFilter} onChange={(e) => setOwnershipFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Ownership</option>
            <option value="Rented">Rented</option>
            <option value="Owned">Owned</option>
          </Select>
        </div>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<DoorOpen className="h-8 w-8" />}
          title="No units match your filters"
          action={<Button variant="primary" onClick={openCreate}>Add Unit</Button>}
        />
      ) : viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-4 py-3.5 font-medium">Unit & Building</th>
                <th className="px-3.5 py-3.5 font-medium">Type & Layout</th>
                <th className="px-3.5 py-3.5 font-medium">Floor / Size</th>
                <th className="px-3.5 py-3.5 font-medium">Ownership</th>
                <th className="px-3.5 py-3.5 font-medium">Rate</th>
                <th className="px-3.5 py-3.5 font-medium">Status</th>
                <th className="px-4 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-4 py-3.5 font-medium tabular-nums">
                    <Link href={`/units/${u.id}`} className="text-[var(--fg)] hover:text-[var(--accent)]">
                      Unit {u.unitNumber}{u.displayName ? ` · ${u.displayName}` : ""}
                    </Link>
                    <div className="text-[13px] font-normal text-[var(--fg-subtle)]">{getBuildingName(u.buildingId)}</div>
                  </td>
                  <td className="px-3.5 py-3.5">
                    <div>{u.type} · {u.designation}</div>
                    <div className="text-[13px] tabular-nums text-[var(--fg-subtle)]">
                      {RESIDENTIAL_TYPES.includes(u.type) ? `${u.bedrooms}BR / ${u.bathrooms}BA` : "Commercial"}
                    </div>
                  </td>
                  <td className="px-3.5 py-3.5 tabular-nums text-[var(--fg-muted)] whitespace-nowrap">
                    {u.floor}F · {u.sizeSqm} m²
                  </td>
                  <td className="px-3.5 py-3.5"><Badge>{u.ownershipType}</Badge></td>
                  <td className="px-3.5 py-3.5 font-semibold tabular-nums whitespace-nowrap">{formatJPY(u.rentAmount)}</td>
                  <td className="px-3.5 py-3.5"><StatusBadge status={u.status} /></td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="xs" onClick={() => openEdit(u)}>
                        Edit
                      </Button>
                      <Link href={`/units/${u.id}`}>
                        <Button variant="secondary" size="xs">
                          Detail
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((u) => (
            <Card key={u.id} className="p-5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/units/${u.id}`} className="text-sm font-semibold tabular-nums hover:text-[var(--accent)]">
                      Unit {u.unitNumber}
                    </Link>
                    <div className="truncate text-[13px] text-[var(--fg-muted)]">
                      {getBuildingName(u.buildingId)} · {u.floor}F
                    </div>
                  </div>
                  <StatusBadge status={u.status} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  <Badge>{u.type}</Badge>
                  <Badge>{u.designation}</Badge>
                  <Badge>{u.sizeSqm} m²</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                <span className="text-sm font-semibold tabular-nums">{formatJPY(u.rentAmount)}<span className="font-normal text-[var(--fg-subtle)]">/mo</span></span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="xs" onClick={() => openEdit(u)}>Edit</Button>
                  <Link href={`/units/${u.id}`}><Button variant="secondary" size="xs">View</Button></Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Consolidated 3-Step Unit Wizard (auto-resets on close, closes on Esc, no units.pdfMaxSize leak!) */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        mode={editing ? "edit" : "create"}
        title={editing ? `Edit Unit ${editing.unitNumber}` : "Add New Unit"}
        subtitle="3-step wizard with adaptive room layout and clean ownership settings"
        submitLabel={editing ? "Save Unit" : "Create Unit"}
        onSubmit={handleSave}
        steps={[
          { id: "general", title: "General & Ownership", validate: validateStep1 },
          { id: "layout", title: "Layout & Amenities" },
          { id: "media", title: "Media & Documents" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building" required error={errors.buildingId}>
                    <Select
                      value={form.buildingId}
                      onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}
                    >
                      <option value="">Select a building</option>
                      {buildings.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Unit Type" required error={errors.type}>
                    <Select
                      value={form.type}
                      onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Unit["type"] }))}
                    >
                      {(["Residential", "Apartment", "House", "Condo", "Office", "Commercial", "Retail", "Warehouse", "Parking", "Storage", "Other"] as const).map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Unit Number" required error={errors.unitNumber}>
                    <Input value={form.unitNumber} onChange={(e) => setForm((f) => ({ ...f, unitNumber: e.target.value }))} placeholder="e.g., 101, 1003, A-12" />
                  </FieldLabel>
                  <FieldLabel label="Display Name">
                    <Input value={form.displayName ?? ""} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} placeholder="e.g., Corner Suite" />
                  </FieldLabel>
                  <FieldLabel label="Floor">
                    <Input type="number" value={form.floor} onChange={(e) => setForm((f) => ({ ...f, floor: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Designation">
                    <Input value={form.designation} onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))} placeholder="e.g., 1LDK, 2LDK, Studio" />
                  </FieldLabel>
                  <FieldLabel label="Size (m²)">
                    <Input type="number" value={form.sizeSqm} onChange={(e) => setForm((f) => ({ ...f, sizeSqm: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Status" required>
                    <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Unit["status"] }))}>
                      <option value="Available">Available</option>
                      <option value="Occupied">Occupied</option>
                      <option value="Reserved">Reserved</option>
                      <option value="Maintenance">Maintenance</option>
                    </Select>
                  </FieldLabel>
                </div>

                {/* Expanded Ownership Section (required ownershipType visible by default) */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 space-y-3">
                  <div className="text-sm font-semibold text-[var(--fg)]">Ownership & Pricing</div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FieldLabel label="Ownership Type" required>
                      <Select
                        value={form.ownershipType}
                        onChange={(e) => setForm((f) => ({ ...f, ownershipType: e.target.value as Unit["ownershipType"] }))}
                      >
                        <option value="Rented">Rented (Tenant Lease)</option>
                        <option value="Owned">Owned (Condo)</option>
                      </Select>
                    </FieldLabel>
                    <FieldLabel label="Monthly Rent Amount (¥)">
                      <Input type="number" min={0} value={form.rentAmount} onChange={(e) => setForm((f) => ({ ...f, rentAmount: Number(e.target.value) }))} />
                    </FieldLabel>
                  </div>
                  <div className="text-[13px] text-[var(--fg-subtle)]">
                    Optional lease PDF can be attached in Step 3 (PDF only, max 10 MB).
                  </div>
                </div>
              </div>
            );
          }
          if (step === 1) {
            const count = form.amenities.length;
            return (
              <div className="space-y-4">
                {isResidential ? (
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 space-y-3">
                    <div className="text-sm font-semibold">Residential Room Configuration</div>
                    <div className="grid grid-cols-3 gap-3">
                      {([
                        { key: "bedrooms", label: "Bedrooms" },
                        { key: "bathrooms", label: "Bathrooms" },
                        { key: "livingRooms", label: "Living Rooms" },
                      ] as const).map(({ key, label }) => (
                        <div key={key} className="space-y-1">
                          <div className="text-[13px] text-[var(--fg-muted)]">{label}</div>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => setForm((f) => ({ ...f, [key]: Math.max(0, f[key] - 1) }))}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">{form[key]}</span>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => setForm((f) => ({ ...f, [key]: f[key] + 1 }))}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 px-3 py-2.5 text-sm text-[var(--fg-muted)]">
                    Room steppers are automatically hidden for <strong>{form.type}</strong> units.
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-sm font-semibold">
                    Unit Amenities ({count} {count === 1 ? "amenity" : "amenities"} selected)
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {UNIT_AMENITIES.map((a) => (
                      <div key={a} className="rounded-xl border border-[var(--border)] px-2.5 py-2">
                        <Checkbox
                          checked={form.amenities.includes(a)}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              amenities: f.amenities.includes(a)
                                ? f.amenities.filter((x) => x !== a)
                                : [...f.amenities, a],
                            }))
                          }
                          label={a}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="space-y-3">
              {["Cover & Unit Photos (JPG, PNG, WebP)", "Floor Plan & Drawings (Image / PDF)", "Lease Agreement PDF (Optional, max 10 MB)"].map((label) => (
                <div key={label} className="flex items-center justify-between rounded-2xl border border-dashed border-[var(--border-strong)] p-5">
                  <div className="flex items-center gap-2 text-sm">
                    <Upload className="h-4 w-4 text-[var(--fg-subtle)]" />
                    <span>{label}</span>
                  </div>
                  <Button variant="secondary" size="xs" type="button" onClick={() => toast.info("Upload picker simulated")}>
                    Select File
                  </Button>
                </div>
              ))}
              <FieldLabel label="Internal Notes">
                <Textarea rows={2} value={form.notes ?? ""} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Unit handover notes or metering details..." />
              </FieldLabel>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
