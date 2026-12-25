"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Building2, Edit3, ExternalLink, MapPin, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { BUILDING_AMENITIES, Building } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { canMutateResource } from "@/lib/rbac";
import { slugify } from "@/lib/utils";
import {
  Badge,
  BuildingArtwork,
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

const EMPTY_FORM = {
  name: "",
  slug: "",
  type: "Residential" as Building["type"],
  status: "Active" as Building["status"],
  floors: 10,
  parkingSpaces: 40,
  yearBuilt: 2024,
  description: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Japan",
  phone: "",
  email: "",
  amenities: [] as string[],
  policies: {
    requireVisitorApproval: true,
    enableFamilyAccounts: true,
    petsAllowed: false,
  },
};

export default function BuildingsPage() {
  const { currentUser, buildings, units, tenants, addBuilding, updateBuilding } = useAppStore();
  const canCreateBuilding = currentUser ? canMutateResource(currentUser.role, "buildings", "POST") : false;
  const isMobile = useMediaQuery("(max-width:767px)");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("list");
  useEffect(() => {
    if (isMobile) setViewMode("card");
  }, [isMobile]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<Building | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(
    () =>
      buildings.filter((b) => {
        const matchesSearch =
          !search ||
          b.name.toLowerCase().includes(search.toLowerCase()) ||
          b.address.toLowerCase().includes(search.toLowerCase()) ||
          b.city.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "All" || b.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [buildings, search, statusFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setWizardOpen(true);
  };

  const openEdit = (b: Building) => {
    setEditing(b);
    setForm({
      name: b.name,
      slug: b.slug,
      type: b.type,
      status: b.status,
      floors: b.floors,
      parkingSpaces: b.parkingSpaces,
      yearBuilt: b.yearBuilt,
      description: b.description,
      address: b.address,
      city: b.city,
      state: b.state,
      postalCode: b.postalCode,
      country: b.country,
      phone: b.phone,
      email: b.email,
      amenities: b.amenities,
      policies: { ...b.policies },
    });
    setErrors({});
    setWizardOpen(true);
  };

  const validateStep1 = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Building name is required";
    if (!form.slug.trim()) next.slug = "Slug is required";
    if (!form.floors || form.floors < 1) next.floors = "Floors must be at least 1";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = () => {
    const next: Record<string, string> = {};
    if (!form.address.trim()) next.address = "Street address is required";
    if (!form.city.trim()) next.city = "City is required";
    if (!form.country.trim()) next.country = "Country is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = () => {
    if (editing) {
      updateBuilding({ ...editing, ...form });
      toast.success(`Updated "${form.name}"`);
    } else {
      addBuilding({
        ...form,
        accentGradient: "from-sky-500/20 via-indigo-500/10 to-purple-500/20",
      });
      toast.success(`Created building "${form.name}"`);
    }
    setWizardOpen(false);
  };

  const toggleAmenity = (item: string) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(item)
        ? f.amenities.filter((a) => a !== item)
        : [...f.amenities, item],
    }));
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Property & Residents" }, { label: "Buildings" }]}
        title="Buildings"
        description="Manage portfolio properties, building policies, amenities, and architectural documents"
        actions={
          canCreateBuilding ? (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Building
            </Button>
          ) : undefined
        }
      />

      <KpiStrip
        items={[
          { label: "Total Buildings", value: buildings.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "Active Properties", value: buildings.filter((b) => b.status === "Active").length, tone: "success", active: statusFilter === "Active", onClick: () => setStatusFilter("Active") },
          { label: "Total Units", value: units.length },
          { label: "Total Residents", value: tenants.length },
          { label: "Total Parking Bays", value: buildings.reduce((s, b) => s + b.parkingSpaces, 0) },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search buildings by name, address, or city..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      >
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Under Maintenance">Under Maintenance</option>
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-8 w-8" />}
          title="No buildings found"
          description="Try clearing your filters or create a new building property."
          action={<Button variant="primary" onClick={openCreate}>Add Building</Button>}
        />
      ) : viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5 font-medium">Building</th>
                <th className="px-5 py-3.5 font-medium">Location</th>
                <th className="px-5 py-3.5 font-medium">Type</th>
                <th className="px-5 py-3.5 font-medium">Units</th>
                <th className="px-5 py-3.5 font-medium">Floors</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((b) => {
                const unitCount = units.filter((u) => u.buildingId === b.id).length;
                return (
                  <tr key={b.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-5 py-3.5">
                      <Link href={`/buildings/${b.id}`} className="font-medium text-[var(--fg)] hover:text-[var(--accent)] whitespace-nowrap">
                        {b.name}
                      </Link>
                      <div className="text-xs font-mono text-[var(--fg-subtle)] whitespace-nowrap">{b.slug}</div>
                    </td>
                    <td className="px-5 py-3.5 text-[var(--fg-muted)]">
                      {b.address}, {b.city}, {b.state}
                    </td>
                    <td className="px-5 py-3.5"><Badge>{b.type}</Badge></td>
                    <td className="px-5 py-3.5 tabular-nums font-medium">{unitCount}</td>
                    <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{b.floors}F</td>
                    <td className="px-5 py-3.5"><StatusBadge status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="xs" onClick={() => openEdit(b)}>
                          <Edit3 className="h-4 w-4" /> Edit
                        </Button>
                        <Link
                          href={`/buildings/${b.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-on-soft)] hover:bg-[var(--nav-active-bg)] transition-colors whitespace-nowrap"
                        >
                          Details <ExternalLink className="h-3.5 w-3.5" />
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
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((b) => {
            const unitCount = units.filter((u) => u.buildingId === b.id).length;
            const tenantCount = tenants.filter((t) => t.buildingId === b.id).length;
            return (
              <Card key={b.id} className="flex flex-col p-5 hover:border-[var(--border-strong)] transition-colors">
                <BuildingArtwork name={b.name} gradient={b.accentGradient} className="mb-3 h-24" />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/buildings/${b.id}`} className="block truncate text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)]">
                      {b.name}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-[var(--fg-muted)]">
                      <MapPin className="h-4 w-4 shrink-0" />
                      {b.address}, {b.city}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-[var(--fg-muted)]">{b.description}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-subtle)]/60 p-2 text-center">
                  <div>
                    <div className="text-sm font-semibold tabular-nums">{unitCount}</div>
                    <div className="text-sm text-[var(--fg-subtle)]">Units</div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold tabular-nums">{tenantCount}</div>
                    <div className="text-sm text-[var(--fg-subtle)]">Tenants</div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold tabular-nums">{b.floors}F</div>
                    <div className="text-sm text-[var(--fg-subtle)]">Floors</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                  <Button variant="ghost" size="xs" onClick={() => openEdit(b)}>
                    <Edit3 className="h-4 w-4" /> Edit
                  </Button>
                  <Link
                    href={`/buildings/${b.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-on-soft)] hover:bg-[var(--nav-active-bg)] transition-colors whitespace-nowrap"
                  >
                    Open Building <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Consolidated 4-Step Wizard (PRD 4.2: Basic Info & Policies combined; random-access Edit stepper!) */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        mode={editing ? "edit" : "create"}
        title={editing ? `Edit Building — ${editing.name}` : "Add New Building"}
        subtitle="Complete building details, contact info, amenities, and policies."
        submitLabel={editing ? "Save Building" : "Create Building"}
        onSubmit={handleSave}
        steps={[
          { id: "basic", title: "Basic Info & Policies", validate: validateStep1 },
          { id: "location", title: "Location & Contact", validate: validateStep2 },
          { id: "amenities", title: "Amenities" },
          { id: "media", title: "Media & Documents" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building Name" required error={errors.name}>
                    <Input
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          name: e.target.value,
                          slug: editing ? f.slug : slugify(e.target.value),
                        }))
                      }
                      placeholder="e.g., Sora Tower"
                    />
                  </FieldLabel>
                  <FieldLabel label="Slug" required error={errors.slug}>
                    <Input
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                      placeholder="e.g., sora-tower"
                    />
                  </FieldLabel>
                  <FieldLabel label="Building Type" required>
                    <Select
                      value={form.type}
                      onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Building["type"] }))}
                    >
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Mixed Use">Mixed Use</option>
                      <option value="Industrial">Industrial</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Status" required>
                    <Select
                      value={form.status}
                      onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Building["status"] }))}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Under Maintenance">Under Maintenance</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Number of Floors" required error={errors.floors}>
                    <Input
                      type="number"
                      min={1}
                      value={form.floors}
                      onChange={(e) => setForm((f) => ({ ...f, floors: Number(e.target.value) }))}
                    />
                  </FieldLabel>
                  <FieldLabel label="Parking Spaces">
                    <Input
                      type="number"
                      min={0}
                      value={form.parkingSpaces}
                      onChange={(e) => setForm((f) => ({ ...f, parkingSpaces: Number(e.target.value) }))}
                    />
                  </FieldLabel>
                  <FieldLabel label="Year Built">
                    <Input
                      type="number"
                      value={form.yearBuilt}
                      onChange={(e) => setForm((f) => ({ ...f, yearBuilt: Number(e.target.value) }))}
                    />
                  </FieldLabel>
                </div>
                <FieldLabel label="Description">
                  <Textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Brief description of the building..."
                  />
                </FieldLabel>

                {/* Consolidated Policies section (eliminates over-fragmented 3-checkbox step) */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 space-y-2">
                  <div className="text-sm font-semibold text-[var(--fg)]">Building Policies</div>
                  <div className="flex flex-col gap-2">
                    <Checkbox
                      checked={form.policies.requireVisitorApproval}
                      onChange={(v) => setForm((f) => ({ ...f, policies: { ...f.policies, requireVisitorApproval: v } }))}
                      label="Require admin approval for visitor passes"
                    />
                    <Checkbox
                      checked={form.policies.enableFamilyAccounts}
                      onChange={(v) => setForm((f) => ({ ...f, policies: { ...f.policies, enableFamilyAccounts: v } }))}
                      label="Enable family member resident portal accounts"
                    />
                    <Checkbox
                      checked={form.policies.petsAllowed}
                      onChange={(v) => setForm((f) => ({ ...f, policies: { ...f.policies, petsAllowed: v } }))}
                      label="Pets allowed on premises"
                    />
                  </div>
                </div>
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Street Address" required error={errors.address} className="sm:col-span-2">
                  <Input
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="e.g., 3-21-8 Minami-Aoyama"
                  />
                </FieldLabel>
                <FieldLabel label="City" required error={errors.city}>
                  <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} placeholder="e.g., Minato-ku" />
                </FieldLabel>
                <FieldLabel label="State / Prefecture" required>
                  <Input value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} placeholder="e.g., Tokyo" />
                </FieldLabel>
                <FieldLabel label="Postal Code" required>
                  <Input value={form.postalCode} onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))} placeholder="e.g., 107-0062" />
                </FieldLabel>
                <FieldLabel label="Country" required error={errors.country}>
                  <Input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} placeholder="Japan" />
                </FieldLabel>
                <FieldLabel label="Phone Number">
                  <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+81 3-5550-1920" />
                </FieldLabel>
                <FieldLabel label="Email Address">
                  <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="ops@building.jp" />
                </FieldLabel>
              </div>
            );
          }
          if (step === 2) {
            return (
              <div className="space-y-3">
                <div className="text-sm text-[var(--fg-muted)]">
                  Select available building-wide amenities ({form.amenities.length} selected)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BUILDING_AMENITIES.map((a) => (
                    <div key={a} className="rounded-xl border border-[var(--border)] px-2.5 py-2">
                      <Checkbox checked={form.amenities.includes(a)} onChange={() => toggleAmenity(a)} label={a} />
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          return (
            <div className="space-y-3">
              {(["Cover Photo (JPG, PNG, WebP)", "Building Photos (Multiple)", "Drawings & Floor Plans (Image / PDF)", "Catalogs & Documents (PDF only)"] as const).map(
                (label) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/30 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Upload className="h-4 w-4 text-[var(--fg-subtle)]" />
                      <div>
                        <div className="text-sm font-medium text-[var(--fg)]">{label}</div>
                        <div className="text-[13px] text-[var(--fg-subtle)]">Served with proper CORS/CORP headers</div>
                      </div>
                    </div>
                    <Button variant="secondary" size="xs" type="button" onClick={() => toast.info("File picker simulated in local prototype")}>
                      Choose File
                    </Button>
                  </div>
                )
              )}
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
