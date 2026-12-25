"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Edit3, ExternalLink, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Tenant } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import {
  Button,
  Card,
  Checkbox,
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

function TenantsContent() {
  const searchParams = useSearchParams();
  const {
    locale,
    buildings,
    units,
    tenants,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addTenant,
    updateTenant,
  } = useAppStore();

  const isMobile = useMediaQuery("(max-width:767px)");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("list");
  useEffect(() => {
    if (isMobile) setViewMode("card");
  }, [isMobile]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [createAccount, setCreateAccount] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState({
    buildingId: defaultBuilding,
    unitId: units[0]?.id ?? "",
    name: "",
    email: "",
    phone: "",
    idNumber: "",
    gender: "Prefer Not to Say" as Tenant["gender"],
    birthDate: "1992-05-15",
    address: "",
    postalCode: "",
    moveInDate: "2026-12-20",
    moveOutDate: "",
    status: "Pending" as Tenant["status"],
    depositPaid: 250000,
    depositReturned: 0,
    emergencyContacts: [] as { name: string; relation: string; phone: string }[],
    notes: "",
  });

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      openCreate();
    }
  }, [searchParams]);

  const scopedTenants = filterByBuilding(tenants);
  const filtered = useMemo(
    () =>
      scopedTenants.filter((t) => {
        const unitNum = units.find((u) => u.id === t.unitId)?.unitNumber ?? "";
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.idNumber.toLowerCase().includes(q) ||
          unitNum.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || t.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [scopedTenants, units, search, statusFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setCreateAccount(true);
    setForm({
      buildingId: defaultBuilding,
      unitId: units.find((u) => u.buildingId === defaultBuilding)?.id ?? "",
      name: "",
      email: "",
      phone: "",
      idNumber: "",
      gender: "Prefer Not to Say",
      birthDate: "1992-05-15",
      address: "",
      postalCode: "",
      moveInDate: "2026-12-20",
      moveOutDate: "",
      status: "Pending",
      depositPaid: 250000,
      depositReturned: 0,
      emergencyContacts: [],
      notes: "",
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (t: Tenant) => {
    setEditing(t);
    setForm({
      buildingId: t.buildingId,
      unitId: t.unitId,
      name: t.name,
      email: t.email,
      phone: t.phone,
      idNumber: t.idNumber,
      gender: t.gender,
      birthDate: t.birthDate,
      address: t.address,
      postalCode: t.postalCode,
      moveInDate: t.moveInDate,
      moveOutDate: t.moveOutDate ?? "",
      status: t.status,
      depositPaid: t.depositPaid,
      depositReturned: t.depositReturned,
      emergencyContacts: t.emergencyContacts,
      notes: t.notes ?? "",
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Tenant name is required";
    if (!form.email.trim()) next.email = "Email is required";
    if (!form.unitId) next.unitId = "Assign Unit is required";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (editing) {
      updateTenant({
        ...editing,
        ...form,
      });
      toast.success(`Updated tenant ${form.name}`);
    } else {
      addTenant({
        ...form,
        familyMembers: [],
        pets: [],
      });
      toast.success(`Added tenant ${form.name}`);
    }
    setModalOpen(false);
  };

  const buildingUnits = units.filter((u) => u.buildingId === form.buildingId);

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Property & Residents" }, { label: "Tenants" }]}
        title="Tenants & Households"
        description="Manage residents, unit assignments, emergency contacts, family members, and pets"
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Tenant
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Tenants", value: scopedTenants.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Active", value: scopedTenants.filter((t) => t.status === "Active").length, tone: "success", active: statusFilter === "Active", onClick: () => setStatusFilter("Active") },
          { label: "Pending Move-In", value: scopedTenants.filter((t) => t.status === "Pending").length, tone: "warning", active: statusFilter === "Pending", onClick: () => setStatusFilter("Pending") },
          { label: "Notice Given", value: scopedTenants.filter((t) => t.status === "Notice Given").length, tone: "warning", active: statusFilter === "Notice Given", onClick: () => setStatusFilter("Notice Given") },
          { label: "Moved Out", value: scopedTenants.filter((t) => t.status === "Moved Out").length, active: statusFilter === "Moved Out", onClick: () => setStatusFilter("Moved Out") },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, email, ID, or unit..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      >
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Notice Given">Notice Given</option>
          <option value="Moved Out">Moved Out</option>
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8" />}
          title="No tenants found"
          action={<Button variant="primary" onClick={openCreate}>Add Tenant</Button>}
        />
      ) : viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-4 py-3.5 font-medium">Tenant</th>
                <th className="px-4 py-3.5 font-medium">Building / Unit</th>
                <th className="px-4 py-3.5 font-medium">Contact</th>
                <th className="px-4 py-3.5 font-medium whitespace-nowrap">Move-In</th>
                <th className="px-4 py-3.5 font-medium">Status</th>
                <th className="px-4 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((t) => {
                const unit = units.find((u) => u.id === t.unitId);
                return (
                  <tr key={t.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-4 py-3.5 max-w-[210px]">
                      <Link href={`/tenants/${t.id}`} className="block truncate font-medium text-[var(--fg)] hover:text-[var(--accent)]" title={t.name}>
                        {t.name}
                      </Link>
                      <div className="truncate font-mono text-xs text-[var(--fg-subtle)]" title={t.idNumber}>
                        {t.idNumber || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-medium tabular-nums">Unit {unit?.unitNumber ?? "—"}</span>
                      <div className="text-xs text-[var(--fg-subtle)]">{getBuildingName(t.buildingId)}</div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[220px]">
                      <div className="whitespace-nowrap tabular-nums text-[var(--fg)]">{t.phone}</div>
                      <div className="truncate text-xs text-[var(--fg-subtle)]" title={t.email}>
                        {t.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap tabular-nums text-[var(--fg-muted)]">
                      {formatDate(t.moveInDate, locale)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="ghost" size="xs" onClick={() => openEdit(t)}>
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Link
                          href={`/tenants/${t.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-on-soft)] hover:bg-[var(--nav-active-bg)] transition-colors whitespace-nowrap"
                        >
                          Profile <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => {
            const unit = units.find((u) => u.id === t.unitId);
            return (
              <Card key={t.id} className="p-5 flex flex-col justify-between gap-3">
                {/* Fixed overflow/overlap: flex min-w-0 truncate with tooltip */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Link href={`/tenants/${t.id}`} className="block truncate text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)]" title={t.name}>
                      {t.name}
                    </Link>
                    <div className="truncate text-[13px] text-[var(--fg-muted)]" title={t.email}>
                      {t.email}
                    </div>
                  </div>
                  <StatusBadge status={t.status} className="shrink-0" />
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--surface-subtle)]/50 p-2 text-[13px]">
                  <div>
                    <div className="text-[var(--fg-subtle)]">Unit</div>
                    <div className="font-medium tabular-nums">Unit {unit?.unitNumber ?? "—"}</div>
                  </div>
                  <div>
                    <div className="text-[var(--fg-subtle)]">Move-In</div>
                    <div className="font-medium tabular-nums">{formatDate(t.moveInDate, locale)}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-2">
                  <Button variant="ghost" size="xs" onClick={() => openEdit(t)}>Edit</Button>
                  <Link href={`/tenants/${t.id}`}><Button variant="secondary" size="xs">View Profile</Button></Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Tenant Modal — Lease Information EXPANDED by default so Assign Unit * is visible! */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Tenant — ${editing.name}` : "Add New Tenant"}
        subtitle="Required unit assignment and basic info are always visible by default"
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave}>{editing ? "Save Changes" : "Create Tenant"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {!editing && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3">
              <Checkbox
                checked={createAccount}
                onChange={setCreateAccount}
                label="Create new resident portal user account for this tenant"
              />
            </div>
          )}

          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[var(--fg)]">Basic Information</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FieldLabel label="Full Name" required error={errors.name}>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Haruka Sato" />
              </FieldLabel>
              <FieldLabel label="Email Address" required error={errors.email}>
                <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="resident@email.jp" />
              </FieldLabel>
              <FieldLabel label="Phone">
                <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+81 90-0000-0000" />
              </FieldLabel>
              <FieldLabel label="Identification Number">
                <Input value={form.idNumber} onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))} placeholder="JP-00000000" />
              </FieldLabel>
              <FieldLabel label="Gender">
                <Select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as Tenant["gender"] }))}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer Not to Say">Prefer Not to Say</option>
                </Select>
              </FieldLabel>
              <FieldLabel label="Birth Date">
                <Input type="date" value={form.birthDate} onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))} />
              </FieldLabel>
            </div>
          </div>

          {/* Always Expanded Lease & Unit Assignment (fixes audit bug!) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/30 p-5 space-y-3">
            <div className="text-sm font-semibold text-[var(--fg)]">Unit & Lease Assignment</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FieldLabel label="Building" required>
                <Select
                  value={form.buildingId}
                  onChange={(e) => {
                    const nextBld = e.target.value;
                    const firstUnit = units.find((u) => u.buildingId === nextBld)?.id ?? "";
                    setForm((f) => ({ ...f, buildingId: nextBld, unitId: firstUnit }));
                  }}
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </Select>
              </FieldLabel>
              <FieldLabel label="Assign Unit" required error={errors.unitId}>
                <Select value={form.unitId} onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}>
                  <option value="">Select unit...</option>
                  {buildingUnits.map((u) => (
                    <option key={u.id} value={u.id}>Unit {u.unitNumber} ({u.designation} · {u.status})</option>
                  ))}
                </Select>
              </FieldLabel>
              <FieldLabel label="Move-In Date">
                <Input type="date" value={form.moveInDate} onChange={(e) => setForm((f) => ({ ...f, moveInDate: e.target.value }))} />
              </FieldLabel>
              <FieldLabel label="Status">
                <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Tenant["status"] }))}>
                  <option value="Pending">Pending</option>
                  <option value="Active">Active</option>
                  <option value="Notice Given">Notice Given</option>
                  <option value="Moved Out">Moved Out</option>
                </Select>
              </FieldLabel>
              <FieldLabel label="Deposit Paid (¥)">
                <Input type="number" min={0} value={form.depositPaid} onChange={(e) => setForm((f) => ({ ...f, depositPaid: Number(e.target.value) }))} />
              </FieldLabel>
              <FieldLabel label="Deposit Returned (¥)">
                <Input type="number" min={0} value={form.depositReturned} onChange={(e) => setForm((f) => ({ ...f, depositReturned: Number(e.target.value) }))} />
              </FieldLabel>
            </div>
          </div>

          {/* Accessible Emergency Contacts with clear labeled button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-[var(--fg)]">Emergency Contacts</div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    emergencyContacts: [...f.emergencyContacts, { name: "", relation: "", phone: "" }],
                  }))
                }
              >
                <Plus className="h-4 w-4" /> Add Emergency Contact
              </Button>
            </div>
            {form.emergencyContacts.length === 0 ? (
              <p className="text-[13px] text-[var(--fg-subtle)]">No emergency contacts added yet.</p>
            ) : (
              form.emergencyContacts.map((ec, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-7 items-center">
                  <Input
                    className="sm:col-span-2"
                    placeholder="Name"
                    value={ec.name}
                    onChange={(e) => {
                      const next = [...form.emergencyContacts];
                      next[idx] = { ...ec, name: e.target.value };
                      setForm((f) => ({ ...f, emergencyContacts: next }));
                    }}
                  />
                  <Input
                    className="sm:col-span-2"
                    placeholder="Relation"
                    value={ec.relation}
                    onChange={(e) => {
                      const next = [...form.emergencyContacts];
                      next[idx] = { ...ec, relation: e.target.value };
                      setForm((f) => ({ ...f, emergencyContacts: next }));
                    }}
                  />
                  <Input
                    className="sm:col-span-2"
                    placeholder="Phone"
                    value={ec.phone}
                    onChange={(e) => {
                      const next = [...form.emergencyContacts];
                      next[idx] = { ...ec, phone: e.target.value };
                      setForm((f) => ({ ...f, emergencyContacts: next }));
                    }}
                  />
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    aria-label="Remove emergency contact"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        emergencyContacts: f.emergencyContacts.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              ))
            )}
          </div>

          <FieldLabel label="Additional Notes">
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Preferences or special instructions..." />
          </FieldLabel>
        </div>
      </Modal>
    </div>
  );
}

export default function TenantsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--fg-subtle)]">Loading tenants...</div>}>
      <TenantsContent />
    </Suspense>
  );
}
