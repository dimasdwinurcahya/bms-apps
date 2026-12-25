"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Edit3, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_OPERATING_HOURS, Facility, FacilityBooking } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { canMutateResource } from "@/lib/rbac";
import { formatDate, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";
import { OperatingHoursEditor } from "@/components/ui/operating-hours";

export default function FacilitiesPage() {
  const {
    locale,
    currentUser,
    buildings,
    facilities,
    bookings,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addFacility,
    updateFacility,
    updateBookingStatus,
  } = useAppStore();

  const canManageFacilities = currentUser
    ? canMutateResource(currentUser.role, "facilities", "POST")
    : false;

  const [tab, setTab] = useState("facilities");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<Facility | null>(null);
  const [cancelTarget, setCancelTarget] = useState<FacilityBooking | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState<Omit<Facility, "id">>({
    buildingId: defaultBuilding,
    name: "",
    description: "",
    type: "Meeting Room",
    status: "Active",
    rateAmount: 3000,
    ratePeriod: "Hour",
    minPeople: 1,
    maxPeople: 10,
    minUsageMinutes: 60,
    maxUsageMinutes: 240,
    bufferBefore: 15,
    bufferAfter: 15,
    minNoticeHours: 2,
    maxNoticeHours: 336,
    cancellationWindowHours: 12,
    cancellationFinePct: 25,
    allowedFor: "Both Residents and Guests",
    requiresApproval: false,
    allowOverlap: false,
    equipment: "",
    operatingHours: DEFAULT_OPERATING_HOURS,
  });

  const scopedFacilities = filterByBuilding(facilities);
  const scopedBookings = filterByBuilding(bookings);

  const filteredFacilities = useMemo(
    () =>
      scopedFacilities.filter((f) => {
        const q = search.toLowerCase();
        const matchesQ = !q || f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q);
        const matchesType = typeFilter === "All" || f.type === typeFilter;
        return matchesQ && matchesType;
      }),
    [scopedFacilities, search, typeFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      buildingId: defaultBuilding,
      name: "",
      description: "",
      type: "Meeting Room",
      status: "Active",
      rateAmount: 3000,
      ratePeriod: "Hour",
      minPeople: 1,
      maxPeople: 10,
      minUsageMinutes: 60,
      maxUsageMinutes: 240,
      bufferBefore: 15,
      bufferAfter: 15,
      minNoticeHours: 2,
      maxNoticeHours: 336,
      cancellationWindowHours: 12,
      cancellationFinePct: 25,
      allowedFor: "Both Residents and Guests",
      requiresApproval: false,
      allowOverlap: false,
      equipment: "",
      operatingHours: DEFAULT_OPERATING_HOURS,
    });
    setErrors({});
    setWizardOpen(true);
  };

  const openEdit = (f: Facility) => {
    setEditing(f);
    const { id: _id, ...rest } = f;
    setForm(rest);
    setErrors({});
    setWizardOpen(true);
  };

  const validateStep1 = () => {
    const next: Record<string, string> = {};
    if (!form.buildingId) next.buildingId = "Building selection is required";
    if (!form.name.trim()) next.name = "Facility name is required";
    if (form.maxPeople < form.minPeople) next.maxPeople = "Max capacity must be ≥ min capacity";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Amenities & Catalog" }, { label: "Facilities & Bookings" }]}
        title="Facilities & Bookings"
        description="Shared building amenities, booking policies, and live resident reservation approvals"
        actions={
          canManageFacilities ? (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Facility
            </Button>
          ) : undefined
        }
      />

      <KpiStrip
        items={[
          { label: "Total Facilities", value: scopedFacilities.length },
          { label: "Active Facilities", value: scopedFacilities.filter((f) => f.status === "Active").length, tone: "success" },
          { label: "Total Bookings", value: scopedBookings.length },
          { label: "Pending Approval", value: scopedBookings.filter((b) => b.status === "Pending").length, tone: "warning" },
          { label: "Confirmed Revenue", value: formatJPY(scopedBookings.filter((b) => b.status === "Confirmed").reduce((s, b) => s + b.totalAmount, 0)), tone: "info" },
        ]}
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "facilities", label: "Facilities", count: scopedFacilities.length },
          { id: "bookings", label: "Bookings", count: scopedBookings.length },
        ]}
      />

      {tab === "facilities" ? (
        <>
          <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search facilities...">
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-44">
              <option value="All">All Types</option>
              {["Gym", "Meeting Room", "Pool", "Party Lounge", "BBQ Area", "Parking", "Other"].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </FilterToolbar>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                  <th className="px-5 py-3.5">Facility</th>
                  <th className="px-5 py-3.5">Building</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Capacity</th>
                  <th className="px-5 py-3.5">Rate</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredFacilities.map((f) => (
                  <tr key={f.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-5 py-3.5">
                      <div className="font-medium">{f.name}</div>
                      <div className="text-[13px] text-[var(--fg-subtle)] truncate max-w-xs">{f.description}</div>
                    </td>
                    <td className="px-5 py-3.5 text-[var(--fg-muted)]">{getBuildingName(f.buildingId)}</td>
                    <td className="px-5 py-3.5"><Badge>{f.type}</Badge></td>
                    <td className="px-5 py-3.5 tabular-nums">{f.minPeople}–{f.maxPeople} ppl</td>
                    <td className="px-5 py-3.5 font-medium tabular-nums">
                      {f.rateAmount === 0 ? "Free" : `${formatJPY(f.rateAmount)} / ${f.ratePeriod}`}
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={f.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="xs" variant="ghost" onClick={() => setTab("bookings")}>
                          <CalendarClock className="h-4 w-4" /> View Bookings
                        </Button>
                        {canManageFacilities && (
                          <Button size="xs" variant="secondary" onClick={() => openEdit(f)}>
                            <Edit3 className="h-4 w-4" /> Edit
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Facility</th>
                <th className="px-5 py-3.5">Resident</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Guests</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {scopedBookings.map((b) => {
                const fac = facilities.find((f) => f.id === b.facilityId);
                return (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-medium">{fac?.name ?? "Facility"}</td>
                    <td className="px-5 py-3.5">{b.tenantName} <span className="text-[var(--fg-subtle)]">(Unit {b.unitNumber})</span></td>
                    <td className="px-5 py-3.5 tabular-nums">{formatDate(b.date, locale)} · {b.timeSlot}</td>
                    <td className="px-5 py-3.5 tabular-nums">{b.guests}</td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums">{formatJPY(b.totalAmount)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        {b.status === "Pending" && (
                          <Button
                            size="xs"
                            variant="primary"
                            onClick={async () => {
                              const ok = await updateBookingStatus(b.id, "Confirmed");
                              if (ok) toast.success("Booking confirmed");
                            }}
                          >
                            Confirm
                          </Button>
                        )}
                        {b.status !== "Cancelled" && (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => setCancelTarget(b)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Confirmation Dialog for Cancelling Facility Booking */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Facility Booking?"
        description={
          cancelTarget
            ? (() => {
                const fac = facilities.find((f) => f.id === cancelTarget.facilityId);
                const fineNote =
                  fac && fac.cancellationFinePct > 0
                    ? ` Late cancellations within ${fac.cancellationWindowHours}h may incur a ${fac.cancellationFinePct}% fee.`
                    : "";
                return `Cancel ${cancelTarget.tenantName}'s reservation at ${fac?.name ?? "this facility"} on ${cancelTarget.date} (${cancelTarget.timeSlot})?${fineNote}`;
              })()
            : ""
        }
        confirmLabel="Cancel Booking"
        tone="danger"
        onConfirm={async () => {
          if (!cancelTarget) return;
          const ok = await updateBookingStatus(cancelTarget.id, "Cancelled");
          if (ok) toast.info("Booking cancelled");
        }}
      />

      {/* 3-Step Facility Wizard */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        mode={editing ? "edit" : "create"}
        title={editing ? `Edit Facility — ${editing.name}` : "Add New Facility"}
        subtitle="Required capacity & booking rules are always expanded; step state resets on close"
        submitLabel={editing ? "Save Facility" : "Create Facility"}
        onSubmit={() => {
          if (editing) {
            updateFacility({ ...form, id: editing.id });
            toast.success(`Updated ${form.name}`);
          } else {
            addFacility(form);
            toast.success(`Added facility ${form.name}`);
          }
          setWizardOpen(false);
        }}
        steps={[
          { id: "details", title: "Details, Pricing & Rules", validate: validateStep1 },
          { id: "hours", title: "Operating Hours" },
          { id: "media", title: "Photos & Media" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building" required error={errors.buildingId}>
                    <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
                      <option value="">Select a building</option>
                      {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Facility Name" required error={errors.name}>
                    <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Rooftop Pool" />
                  </FieldLabel>
                  <FieldLabel label="Type" required>
                    <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Facility["type"] }))}>
                      {["Gym", "Meeting Room", "Pool", "Party Lounge", "BBQ Area", "Parking", "Other"].map((t) => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Status" required>
                    <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Facility["status"] }))}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Maintenance">Maintenance</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Rate Amount (¥)" required>
                    <Input type="number" min={0} value={form.rateAmount} onChange={(e) => setForm((f) => ({ ...f, rateAmount: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Rate Period" required>
                    <Select value={form.ratePeriod} onChange={(e) => setForm((f) => ({ ...f, ratePeriod: e.target.value as Facility["ratePeriod"] }))}>
                      <option value="Hour">Hour</option>
                      <option value="Day">Day</option>
                      <option value="Week">Week</option>
                      <option value="Month">Month</option>
                    </Select>
                  </FieldLabel>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/30 p-3 space-y-3">
                  <div className="text-sm font-semibold">Capacity & Booking Rules (Required)</div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <FieldLabel label="Min People" required>
                      <Input type="number" min={1} value={form.minPeople} onChange={(e) => setForm((f) => ({ ...f, minPeople: Number(e.target.value) }))} />
                    </FieldLabel>
                    <FieldLabel label="Max People" required error={errors.maxPeople}>
                      <Input type="number" min={1} value={form.maxPeople} onChange={(e) => setForm((f) => ({ ...f, maxPeople: Number(e.target.value) }))} />
                    </FieldLabel>
                    <FieldLabel label="Cancel Window (h)" required>
                      <Input type="number" min={0} value={form.cancellationWindowHours} onChange={(e) => setForm((f) => ({ ...f, cancellationWindowHours: Number(e.target.value) }))} />
                    </FieldLabel>
                    <FieldLabel label="Cancel Fine (%)" required>
                      <Input type="number" min={0} max={100} value={form.cancellationFinePct} onChange={(e) => setForm((f) => ({ ...f, cancellationFinePct: Number(e.target.value) }))} />
                    </FieldLabel>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FieldLabel label="Allowed For" required>
                      <Select value={form.allowedFor} onChange={(e) => setForm((f) => ({ ...f, allowedFor: e.target.value as Facility["allowedFor"] }))}>
                        <option value="Residents Only">Residents Only</option>
                        <option value="Guests Only">Guests Only</option>
                        <option value="Both Residents and Guests">Both Residents and Guests</option>
                      </Select>
                    </FieldLabel>
                    <FieldLabel label="Equipment">
                      <Input value={form.equipment} onChange={(e) => setForm((f) => ({ ...f, equipment: e.target.value }))} placeholder="Projector, Whiteboard..." />
                    </FieldLabel>
                  </div>
                  <div className="flex flex-wrap gap-5">
                    <Checkbox checked={form.requiresApproval} onChange={(v) => setForm((f) => ({ ...f, requiresApproval: v }))} label="Requires admin approval" />
                    <Checkbox checked={form.allowOverlap} onChange={(v) => setForm((f) => ({ ...f, allowOverlap: v }))} label="Allow overlapping bookings" />
                  </div>
                </div>

                <FieldLabel label="Description">
                  <Textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </FieldLabel>
              </div>
            );
          }
          if (step === 1) {
            return (
              <OperatingHoursEditor
                value={form.operatingHours}
                onChange={(operatingHours) => setForm((f) => ({ ...f, operatingHours }))}
              />
            );
          }
          return (
            <div className="flex items-center justify-between rounded-2xl border border-dashed border-[var(--border-strong)] p-5">
              <div className="flex items-center gap-2 text-sm">
                <Upload className="h-4 w-4 text-[var(--fg-subtle)]" />
                <span>Upload Cover & Facility Photos (PNG, JPG, WebP)</span>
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
