"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import MuiToggleButton from "@mui/material/ToggleButton";
import MuiToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ConciergeBell,
  DoorOpen,
  Edit3,
  FileText,
  FolderOpen,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  BUILDING_AMENITIES,
  Building,
  LibraryFile,
  ServiceRequestItem,
  Unit,
  VisitorPass,
} from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { compareUnitNumber, formatDate, formatJPY, slugify } from "@/lib/utils";
import {
  Badge,
  BuildingArtwork,
  Button,
  Card,
  Checkbox,
  EmptyState,
  FieldLabel,
  Input,
  KpiStrip,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

interface BuildingStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "Administrator" | "Maintenance Crew" | "Concierge" | "IoT Integrator";
  status: "Active" | "Inactive";
}

const INITIAL_STAFF: BuildingStaffMember[] = [
  { id: "st-1", name: "Kenji Takahashi", email: "admin@sora-bms.com", phone: "+81 3-5550-1920", role: "Administrator", status: "Active" },
  { id: "st-2", name: "Kenji Sato", email: "k.sato@sora-bms.com", phone: "+81 90-2201-4410", role: "Maintenance Crew", status: "Active" },
  { id: "st-3", name: "Yumi Kato", email: "y.kato@sora-bms.com", phone: "+81 80-7712-9033", role: "Concierge", status: "Active" },
];

export default function BuildingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    locale,
    buildings,
    units,
    tenants,
    facilities,
    bookings,
    services,
    serviceRequests,
    files,
    visitorPasses,
    updateBuilding,
    addUnit,
    addFile,
    updateBookingStatus,
    updateServiceRequestStatus,
    updateVisitorPassStatus,
    addVisitorPass,
  } = useAppStore();

  // Single primary navigation (5 mental-model tabs instead of 2 stacked tab bars with 11 flat tabs)
  const [activeTab, setActiveTab] = useState("overview");
  const [peopleSub, setPeopleSub] = useState<"tenants" | "family" | "pets" | "guests" | "staff">("tenants");
  const [amenitySub, setAmenitySub] = useState<"facilities" | "reservations" | "services" | "requests">("facilities");

  const [unitSearch, setUnitSearch] = useState("");
  const [unitStatus, setUnitStatus] = useState("All");
  const [peopleSearch, setPeopleSearch] = useState("");
  const [amenitySearch, setAmenitySearch] = useState("");
  const [fileSearch, setFileSearch] = useState("");
  const [fileCategory, setFileCategory] = useState("All");

  // Staff state
  const [staffList, setStaffList] = useState<BuildingStaffMember[]>(INITIAL_STAFF);

  // Stay-in-context modals
  const [editBldOpen, setEditBldOpen] = useState(false);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [issuePassOpen, setIssuePassOpen] = useState(false);
  const [uploadFileOpen, setUploadFileOpen] = useState(false);
  const [qrPass, setQrPass] = useState<VisitorPass | null>(null);

  const building = buildings.find((b) => b.id === id);

  // Edit Building form state
  const [bldForm, setBldForm] = useState({
    name: building?.name ?? "",
    slug: building?.slug ?? "",
    type: (building?.type ?? "Residential") as Building["type"],
    status: (building?.status ?? "Active") as Building["status"],
    floors: building?.floors ?? 10,
    parkingSpaces: building?.parkingSpaces ?? 40,
    yearBuilt: building?.yearBuilt ?? 2024,
    description: building?.description ?? "",
    address: building?.address ?? "",
    city: building?.city ?? "",
    state: building?.state ?? "",
    postalCode: building?.postalCode ?? "",
    country: building?.country ?? "Japan",
    phone: building?.phone ?? "",
    email: building?.email ?? "",
    amenities: building?.amenities ?? [],
    policies: building?.policies ?? {
      requireVisitorApproval: true,
      enableFamilyAccounts: true,
      petsAllowed: true,
    },
  });

  // Inline Quick Add Unit state
  const [unitForm, setUnitForm] = useState({
    unitNumber: "",
    displayName: "",
    type: "Apartment" as Unit["type"],
    floor: 1,
    designation: "1LDK",
    sizeSqm: 56,
    status: "Available" as Unit["status"],
    ownershipType: "Rented" as Unit["ownershipType"],
    rentAmount: 240000,
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 1,
  });

  // Staff modal state
  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Maintenance Crew" as BuildingStaffMember["role"],
    active: true,
  });

  // Issue Pass modal state
  const [passForm, setPassForm] = useState({
    tenantId: "",
    visitorName: "",
    visitorPhone: "",
    purpose: "Personal Visit" as VisitorPass["purpose"],
    validFrom: "2026-12-19 10:00",
    validUntil: "2026-12-19 18:00",
  });

  // Inline File Upload modal state
  const [fileForm, setFileForm] = useState({
    title: "",
    fileName: "",
    category: "Contract" as LibraryFile["category"],
    visibleToTenants: false,
    confidential: false,
  });

  if (!building) {
    return (
      <EmptyState
        icon={<Building2 className="h-8 w-8" />}
        title="Building not found"
        description="The requested property could not be located."
        action={
          <Link href="/buildings">
            <Button variant="primary">Back to Buildings</Button>
          </Link>
        }
      />
    );
  }

  const bUnits = units
    .filter((u) => u.buildingId === building.id)
    .sort((a, b) => compareUnitNumber(a.unitNumber, b.unitNumber));
  const bTenants = tenants.filter((t) => t.buildingId === building.id);
  const bFacilities = facilities.filter((f) => f.buildingId === building.id);
  const bBookings = bookings.filter((b) => b.buildingId === building.id);
  const bServices = services.filter((s) => s.buildingId === building.id);
  const bRequests = serviceRequests.filter((r) => r.buildingId === building.id);
  const bFiles = files.filter((f) => f.buildingId === building.id);
  const bGuests = visitorPasses.filter((v) => v.buildingId === building.id);

  const bFamily = useMemo(
    () =>
      bTenants.flatMap((t) => {
        const unitNum = bUnits.find((u) => u.id === t.unitId)?.unitNumber ?? "—";
        return t.familyMembers.map((fm, idx) => ({
          id: `${t.id}-fm-${idx}`,
          name: fm.name,
          relation: fm.relation,
          phone: fm.phone && fm.phone !== "—" ? fm.phone : "No phone on file",
          tenantId: t.id,
          tenantName: t.name,
          unitNumber: unitNum,
        }));
      }),
    [bTenants, bUnits]
  );

  const bPets = useMemo(
    () =>
      bTenants.flatMap((t) => {
        const unitNum = bUnits.find((u) => u.id === t.unitId)?.unitNumber ?? "—";
        return t.pets.map((p, idx) => ({
          id: `${t.id}-pet-${idx}`,
          name: p.name,
          species: p.species,
          breed: p.breed,
          vaccination: idx % 2 === 0 ? "Current" : "Renewal Due",
          tenantId: t.id,
          tenantName: t.name,
          unitNumber: unitNum,
        }));
      }),
    [bTenants, bUnits]
  );

  const occupied = bUnits.filter((u) => u.status === "Occupied").length;
  const available = bUnits.filter((u) => u.status === "Available").length;
  const occRate = bUnits.length ? Math.round((occupied / bUnits.length) * 100) : 0;
  const monthlyRentPotential = bUnits
    .filter((u) => u.status === "Occupied")
    .reduce((sum, u) => sum + u.rentAmount, 0);

  const pendingBookings = bBookings.filter((b) => b.status === "Pending");
  const pendingServiceReqs = bRequests.filter((r) => r.status === "Pending");
  const pendingGuestPasses = bGuests.filter((g) => g.status === "Pending Approval");
  const totalActionItems = pendingBookings.length + pendingServiceReqs.length + pendingGuestPasses.length;

  const peopleTotal = bTenants.length + bFamily.length + bPets.length + bGuests.length + staffList.length;
  const amenitiesTotal = bFacilities.length + bBookings.length + bServices.length + bRequests.length;

  // Filtered datasets
  const filteredUnits = bUnits.filter((u) => {
    const q = unitSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      u.unitNumber.toLowerCase().includes(q) ||
      (u.displayName ?? "").toLowerCase().includes(q) ||
      u.designation.toLowerCase().includes(q);
    const matchesStatus = unitStatus === "All" || u.status === unitStatus;
    return matchesQ && matchesStatus;
  });

  const pq = peopleSearch.trim().toLowerCase();
  const filteredTenants = bTenants.filter(
    (t) => !pq || t.name.toLowerCase().includes(pq) || t.email.toLowerCase().includes(pq)
  );
  const filteredFamily = bFamily.filter(
    (fm) => !pq || fm.name.toLowerCase().includes(pq) || fm.tenantName.toLowerCase().includes(pq)
  );
  const filteredPets = bPets.filter(
    (p) => !pq || p.name.toLowerCase().includes(pq) || p.breed.toLowerCase().includes(pq) || p.tenantName.toLowerCase().includes(pq)
  );
  const filteredGuests = bGuests.filter(
    (g) => !pq || g.visitorName.toLowerCase().includes(pq) || g.code.toLowerCase().includes(pq)
  );
  const filteredStaff = staffList.filter(
    (s) => !pq || s.name.toLowerCase().includes(pq) || s.role.toLowerCase().includes(pq) || s.email.toLowerCase().includes(pq)
  );

  const aq = amenitySearch.trim().toLowerCase();
  const filteredFacilities = bFacilities.filter(
    (f) => !aq || f.name.toLowerCase().includes(aq) || f.type.toLowerCase().includes(aq)
  );
  const filteredBookings = bBookings.filter(
    (b) => !aq || b.tenantName.toLowerCase().includes(aq) || b.unitNumber.toLowerCase().includes(aq)
  );
  const filteredServices = bServices.filter(
    (s) => !aq || s.name.toLowerCase().includes(aq) || s.category.toLowerCase().includes(aq)
  );
  const filteredRequests = bRequests.filter(
    (r) => !aq || r.serviceName.toLowerCase().includes(aq) || r.tenantName.toLowerCase().includes(aq)
  );

  const fq = fileSearch.trim().toLowerCase();
  const filteredFiles = bFiles.filter((fl) => {
    const matchesQ = !fq || fl.title.toLowerCase().includes(fq) || fl.fileName.toLowerCase().includes(fq);
    const matchesCat = fileCategory === "All" || fl.category === fileCategory;
    return matchesQ && matchesCat;
  });

  const openEditBuilding = () => {
    setBldForm({
      name: building.name,
      slug: building.slug,
      type: building.type,
      status: building.status,
      floors: building.floors,
      parkingSpaces: building.parkingSpaces,
      yearBuilt: building.yearBuilt,
      description: building.description,
      address: building.address,
      city: building.city,
      state: building.state,
      postalCode: building.postalCode,
      country: building.country,
      phone: building.phone,
      email: building.email,
      amenities: building.amenities,
      policies: { ...building.policies },
    });
    setEditBldOpen(true);
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      {/* Sleek Hero Header (no bulky collapsible box pushing tabs below the fold) */}
      <PageHeader
        breadcrumbs={[
          { label: "Property & Residents" },
          { label: "Buildings", href: "/buildings" },
          { label: building.name },
        ]}
        title={building.name}
        description={`${building.address}, ${building.city}, ${building.state} ${building.postalCode} · ${building.floors} Floors · Built ${building.yearBuilt}`}
        actions={
          <>
            <Link href="/buildings">
              <Button variant="ghost">
                <ArrowLeft className="h-4 w-4" /> All Buildings
              </Button>
            </Link>
            <Button variant="outline" onClick={openEditBuilding}>
              <Edit3 className="h-4 w-4" /> Edit Building
            </Button>
            <Button variant="primary" onClick={() => setAddUnitOpen(true)}>
              <Plus className="h-4 w-4" /> Add Unit
            </Button>
          </>
        }
      />

      {/* Actionable Portfolio Health Strip — clicking jumps straight to the relevant workspace tab */}
      <KpiStrip
        items={[
          {
            label: "Occupancy",
            value: `${occRate}%`,
            sub: `${occupied} occupied · ${available} available`,
            tone: occRate >= 70 ? "success" : "warning",
            active: activeTab === "units",
            onClick: () => setActiveTab("units"),
          },
          {
            label: "Active Rent Roll",
            value: formatJPY(monthlyRentPotential),
            sub: `${bUnits.length} total units`,
            tone: "info",
            onClick: () => setActiveTab("units"),
          },
          {
            label: "Residents & Household",
            value: bTenants.length,
            sub: `${bFamily.length} family · ${bPets.length} pets`,
            active: activeTab === "people",
            onClick: () => {
              setActiveTab("people");
              setPeopleSub("tenants");
            },
          },
          {
            label: "Needs Approval",
            value: totalActionItems,
            sub: totalActionItems > 0 ? "Review in Overview" : "All caught up",
            tone: totalActionItems > 0 ? "warning" : "success",
            active: activeTab === "overview" && totalActionItems > 0,
            onClick: () => setActiveTab("overview"),
          },
          {
            label: "Building Staff",
            value: staffList.length,
            sub: `${bGuests.length} visitor passes`,
            onClick: () => {
              setActiveTab("people");
              setPeopleSub("staff");
            },
          },
        ]}
      />

      {/* ONE Single Clear Primary Tab Bar (5 Domain Tabs — Zero Double Tab Bars!) */}
      <TabBar
        active={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview", count: totalActionItems > 0 ? totalActionItems : undefined },
          { id: "units", label: "Units", count: bUnits.length },
          { id: "people", label: "People & Access", count: peopleTotal },
          { id: "amenities", label: "Amenities & Services", count: amenitiesTotal },
          { id: "files", label: "Files & Docs", count: bFiles.length },
        ]}
      />

      {/* ===================== TAB 1: EXECUTIVE OVERVIEW & ACTION QUEUE ===================== */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Left 2 Columns: Needs Attention (1-Click Approvals) + Occupancy Breakdown */}
          <div className="lg:col-span-2 space-y-5">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-[var(--accent)]" />
                  <h2 className="text-base font-semibold text-[var(--fg)]">
                    Needs Attention in {building.name}
                  </h2>
                </div>
                <Badge tone={totalActionItems > 0 ? "warning" : "success"} dot>
                  {totalActionItems} pending
                </Badge>
              </div>

              {totalActionItems === 0 ? (
                <div className="rounded-2xl bg-[var(--surface-subtle)]/50 p-6 text-center text-sm text-[var(--fg-muted)]">
                  All bookings, service requests, and visitor passes for this building are up to date.
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {pendingGuestPasses.map((gp) => (
                    <div key={gp.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone="info">Visitor Pass</Badge>
                          <span className="text-sm font-semibold">{gp.visitorName}</span>
                          <span className="text-[13px] text-[var(--fg-subtle)]">→ Unit {gp.unitNumber}</span>
                        </div>
                        <div className="mt-1 text-[13px] text-[var(--fg-muted)]">
                          {gp.purpose} · {gp.validFrom} to {gp.validUntil}
                        </div>
                      </div>
                      <Button
                        size="xs"
                        variant="primary"
                        onClick={() => {
                          updateVisitorPassStatus(gp.id, "Approved");
                          toast.success(`Approved visitor pass for ${gp.visitorName}`);
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve Pass
                      </Button>
                    </div>
                  ))}

                  {pendingBookings.map((bk) => {
                    const fac = bFacilities.find((f) => f.id === bk.facilityId);
                    return (
                      <div key={bk.id} className="flex items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="accent">Facility Booking</Badge>
                            <span className="text-sm font-semibold">{fac?.name ?? "Facility"}</span>
                            <span className="text-[13px] text-[var(--fg-subtle)]">by {bk.tenantName} (Unit {bk.unitNumber})</span>
                          </div>
                          <div className="mt-1 text-[13px] text-[var(--fg-muted)] tabular-nums">
                            {formatDate(bk.date, locale)} · {bk.timeSlot} · {formatJPY(bk.totalAmount)}
                          </div>
                        </div>
                        <Button
                          size="xs"
                          variant="primary"
                          className="shrink-0"
                          onClick={async () => {
                            const ok = await updateBookingStatus(bk.id, "Confirmed");
                            if (ok) toast.success(`Confirmed ${fac?.name} booking`);
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Confirm
                        </Button>
                      </div>
                    );
                  })}

                  {pendingServiceReqs.map((sr) => (
                    <div key={sr.id} className="flex items-center justify-between gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="warning">Service Request</Badge>
                          <span className="text-sm font-semibold">{sr.serviceName}</span>
                          <span className="text-[13px] text-[var(--fg-subtle)]">· {sr.tenantName} (Unit {sr.unitNumber})</span>
                        </div>
                        <div className="mt-1 text-[13px] text-[var(--fg-muted)] tabular-nums">
                          {sr.requestType} · {formatJPY(sr.totalAmount)}
                        </div>
                      </div>
                      <Button
                        size="xs"
                        variant="primary"
                        className="shrink-0"
                        onClick={async () => {
                          const ok = await updateServiceRequestStatus(sr.id, "Approved");
                          if (ok) toast.success(`Approved ${sr.code}`);
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Unit Occupancy Visual Breakdown */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[var(--fg)]">Space & Occupancy Distribution</h2>
                <Button size="xs" variant="ghost" onClick={() => setActiveTab("units")}>
                  Explore all {bUnits.length} units
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(["Occupied", "Available", "Reserved", "Maintenance"] as const).map((status) => {
                  const count = bUnits.filter((u) => u.status === status).length;
                  const pct = bUnits.length ? Math.round((count / bUnits.length) * 100) : 0;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        setUnitStatus(status);
                        setActiveTab("units");
                      }}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/35 p-3.5 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
                    >
                      <StatusBadge status={status} />
                      <div className="mt-2.5 text-2xl font-semibold tabular-nums">{count}</div>
                      <div className="text-xs text-[var(--fg-subtle)]">{pct}% of building</div>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right Column: Property Profile, Contact, Amenities & Policies */}
          <Card className="p-5 space-y-5 h-fit">
            <BuildingArtwork name={building.name} gradient={building.accentGradient} className="h-28" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={building.status} />
                <Badge tone="info">{building.type}</Badge>
              </div>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{building.description}</p>
            </div>

            <div className="space-y-2 border-t border-[var(--border)] pt-4 text-sm text-[var(--fg-muted)]">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[var(--accent)] shrink-0" />
                <span>{building.address}, {building.city}, {building.state}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[var(--accent)] shrink-0" />
                <span className="tabular-nums">{building.phone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[var(--accent)] shrink-0" />
                <span className="truncate">{building.email}</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                Building Policies
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-muted)]">Visitor Pass Approval</span>
                  <Badge tone={building.policies.requireVisitorApproval ? "info" : "neutral"}>
                    {building.policies.requireVisitorApproval ? "Required" : "Auto-approve"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-muted)]">Family Portal Accounts</span>
                  <Badge tone={building.policies.enableFamilyAccounts ? "success" : "neutral"}>
                    {building.policies.enableFamilyAccounts ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-muted)]">Pet Policy</span>
                  <Badge tone={building.policies.petsAllowed ? "success" : "danger"}>
                    {building.policies.petsAllowed ? "Pets Allowed" : "No Pets"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                Amenities ({building.amenities.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {building.amenities.map((a) => (
                  <Badge key={a} tone="neutral">{a}</Badge>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ===================== TAB 2: UNITS ===================== */}
      {activeTab === "units" && (
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                <input
                  value={unitSearch}
                  onChange={(e) => setUnitSearch(e.target.value)}
                  placeholder="Search unit #, name, or layout..."
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]/40 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <Select value={unitStatus} onChange={(e) => setUnitStatus(e.target.value)} className="w-44">
                <option value="All">All Statuses</option>
                <option value="Occupied">Occupied</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Maintenance">Maintenance</option>
              </Select>
            </div>
            <Button variant="primary" size="xs" onClick={() => setAddUnitOpen(true)}>
              <Plus className="h-4 w-4" /> Add Unit
            </Button>
          </div>

          {filteredUnits.length === 0 ? (
            <EmptyState icon={<DoorOpen className="h-8 w-8" />} title="No units match your filter" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">Unit</th>
                    <th className="py-3 pr-4 font-medium">Type & Layout</th>
                    <th className="py-3 pr-4 font-medium">Floor / Size</th>
                    <th className="py-3 pr-4 font-medium">Ownership</th>
                    <th className="py-3 pr-4 font-medium">Monthly Rate</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredUnits.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="py-3 pr-4 font-medium tabular-nums">
                        <Link href={`/units/${u.id}`} className="text-[var(--fg)] hover:text-[var(--accent)]">
                          Unit {u.unitNumber}
                        </Link>
                        {u.displayName && <div className="text-[13px] font-normal text-[var(--fg-subtle)]">{u.displayName}</div>}
                      </td>
                      <td className="py-3 pr-4">{u.type} · {u.designation}</td>
                      <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{u.floor}F · {u.sizeSqm} m²</td>
                      <td className="py-3 pr-4"><Badge>{u.ownershipType}</Badge></td>
                      <td className="py-3 pr-4 font-semibold tabular-nums">{formatJPY(u.rentAmount)}</td>
                      <td className="py-3 pr-4"><StatusBadge status={u.status} /></td>
                      <td className="py-3 text-right">
                        <Link href={`/units/${u.id}`}>
                          <Button size="xs" variant="secondary">Open Unit</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ===================== TAB 3: PEOPLE & ACCESS (UNIFIED SEGMENTED HUB) ===================== */}
      {activeTab === "people" && (
        <Card className="p-5">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-full overflow-x-auto no-scrollbar">
              <MuiToggleButtonGroup
                exclusive
                size="small"
                value={peopleSub}
                onChange={(_, val) => {
                  if (val) {
                    setPeopleSub(val);
                    setPeopleSearch("");
                  }
                }}
                sx={{
                  flexWrap: "nowrap",
                  "& .MuiToggleButton-root": { whiteSpace: "nowrap", flexShrink: 0 },
                }}
              >
                <MuiToggleButton value="tenants">Tenants ({bTenants.length})</MuiToggleButton>
                <MuiToggleButton value="family">Family ({bFamily.length})</MuiToggleButton>
                <MuiToggleButton value="pets">Pets ({bPets.length})</MuiToggleButton>
                <MuiToggleButton value="guests">Guests ({bGuests.length})</MuiToggleButton>
                <MuiToggleButton value="staff">Staff ({staffList.length})</MuiToggleButton>
              </MuiToggleButtonGroup>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-none sm:w-60">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                <input
                  value={peopleSearch}
                  onChange={(e) => setPeopleSearch(e.target.value)}
                  placeholder={`Search ${peopleSub}...`}
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]/40 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              {peopleSub === "tenants" && (
                <Link href="/tenants?action=new">
                  <Button variant="primary" size="xs"><Plus className="h-4 w-4" /> Add Tenant</Button>
                </Link>
              )}
              {peopleSub === "guests" && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => {
                    setPassForm((f) => ({ ...f, tenantId: bTenants[0]?.id ?? "" }));
                    setIssuePassOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Issue Pass
                </Button>
              )}
              {peopleSub === "staff" && (
                <Button variant="primary" size="xs" onClick={() => setStaffModalOpen(true)}>
                  <UserPlus className="h-4 w-4" /> Add Staff
                </Button>
              )}
            </div>
          </div>

          {peopleSub === "tenants" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">Tenant</th>
                    <th className="py-3 pr-4 font-medium">Unit</th>
                    <th className="py-3 pr-4 font-medium">Phone</th>
                    <th className="py-3 pr-4 font-medium">Move-In</th>
                    <th className="py-3 pr-4 font-medium">Household</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredTenants.map((tn) => {
                    const u = bUnits.find((x) => x.id === tn.unitId);
                    return (
                      <tr key={tn.id} className="hover:bg-[var(--surface-subtle)]/40">
                        <td className="py-3 pr-4">
                          <Link href={`/tenants/${tn.id}`} className="font-medium text-[var(--fg)] hover:text-[var(--accent)]">
                            {tn.name}
                          </Link>
                          <div className="text-[13px] text-[var(--fg-subtle)]">{tn.email}</div>
                        </td>
                        <td className="py-3 pr-4 tabular-nums font-medium">Unit {u?.unitNumber ?? "—"}</td>
                        <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{tn.phone}</td>
                        <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{formatDate(tn.moveInDate, locale)}</td>
                        <td className="py-3 pr-4 text-[var(--fg-muted)]">{tn.familyMembers.length} family · {tn.pets.length} pets</td>
                        <td className="py-3 pr-4"><StatusBadge status={tn.status} /></td>
                        <td className="py-3 text-right">
                          <Link href={`/tenants/${tn.id}`}><Button size="xs" variant="secondary">View</Button></Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {peopleSub === "family" && (
            filteredFamily.length === 0 ? (
              <EmptyState icon={<Users className="h-8 w-8" />} title="No family members found" />
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFamily.map((fm) => (
                  <div key={fm.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/25 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold">{fm.name}</span>
                        <Badge tone="info">{fm.relation}</Badge>
                      </div>
                      <div className="mt-1.5 text-sm text-[var(--fg-muted)]">{fm.phone}</div>
                      <div className="mt-1 text-[13px] text-[var(--fg-subtle)]">
                        Tenant: {fm.tenantName} · Unit {fm.unitNumber}
                      </div>
                    </div>
                    <Link href={`/tenants/${fm.tenantId}`}>
                      <Button size="xs" variant="secondary">Open Household</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )
          )}

          {peopleSub === "pets" && (
            filteredPets.length === 0 ? (
              <EmptyState icon={<PawPrint className="h-8 w-8" />} title="No pets registered" />
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPets.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/25 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold">{p.name}</span>
                        <Badge tone={p.vaccination === "Current" ? "success" : "warning"} dot>
                          Vaccine: {p.vaccination}
                        </Badge>
                      </div>
                      <div className="mt-1 text-sm text-[var(--fg-muted)]">{p.species} · {p.breed}</div>
                      <div className="mt-1 text-[13px] text-[var(--fg-subtle)]">
                        Owner: {p.tenantName} · Unit {p.unitNumber}
                      </div>
                    </div>
                    <Link href={`/tenants/${p.tenantId}`}>
                      <Button size="xs" variant="secondary">Open Owner Profile</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )
          )}

          {peopleSub === "guests" && (
            filteredGuests.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-8 w-8" />}
                title="No guest passes issued"
                action={<Button variant="primary" onClick={() => setIssuePassOpen(true)}>Issue Visitor Pass</Button>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                      <th className="py-3 pr-4 font-medium">Visitor</th>
                      <th className="py-3 pr-4 font-medium">Pass Code</th>
                      <th className="py-3 pr-4 font-medium">Host / Purpose</th>
                      <th className="py-3 pr-4 font-medium">Valid Window</th>
                      <th className="py-3 pr-4 font-medium">Status</th>
                      <th className="py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredGuests.map((g) => (
                      <tr key={g.id} className="hover:bg-[var(--surface-subtle)]/40">
                        <td className="py-3 pr-4">
                          <div className="font-medium">{g.visitorName}</div>
                          <div className="text-[13px] text-[var(--fg-subtle)]">{g.visitorPhone}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-[13px]">{g.code}</td>
                        <td className="py-3 pr-4">Unit {g.unitNumber} · <Badge>{g.purpose}</Badge></td>
                        <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{g.validFrom} → {g.validUntil}</td>
                        <td className="py-3 pr-4"><StatusBadge status={g.status} /></td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="xs" variant="ghost" onClick={() => setQrPass(g)}>
                              <QrCode className="h-4 w-4" /> QR
                            </Button>
                            {g.status === "Pending Approval" && (
                              <Button
                                size="xs"
                                variant="primary"
                                onClick={() => {
                                  updateVisitorPassStatus(g.id, "Approved");
                                  toast.success(`Approved pass ${g.code}`);
                                }}
                              >
                                Approve
                              </Button>
                            )}
                            {g.status === "Approved" && (
                              <Button
                                size="xs"
                                variant="secondary"
                                onClick={() => {
                                  updateVisitorPassStatus(g.id, "Checked In");
                                  toast.success(`${g.visitorName} checked in`);
                                }}
                              >
                                Check In
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {peopleSub === "staff" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">Name</th>
                    <th className="py-3 pr-4 font-medium">Email</th>
                    <th className="py-3 pr-4 font-medium">Phone</th>
                    <th className="py-3 pr-4 font-medium">Role</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredStaff.map((st) => (
                    <tr key={st.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="py-3 pr-4 font-medium">{st.name}</td>
                      <td className="py-3 pr-4 text-[var(--fg-muted)]">{st.email}</td>
                      <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{st.phone}</td>
                      <td className="py-3 pr-4"><Badge tone="accent">{st.role}</Badge></td>
                      <td className="py-3"><StatusBadge status={st.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ===================== TAB 4: AMENITIES & SERVICES (UNIFIED SEGMENTED HUB) ===================== */}
      {activeTab === "amenities" && (
        <Card className="p-5">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-full overflow-x-auto no-scrollbar">
              <MuiToggleButtonGroup
                exclusive
                size="small"
                value={amenitySub}
                onChange={(_, val) => {
                  if (val) {
                    setAmenitySub(val);
                    setAmenitySearch("");
                  }
                }}
                sx={{
                  flexWrap: "nowrap",
                  "& .MuiToggleButton-root": { whiteSpace: "nowrap", flexShrink: 0 },
                }}
              >
                <MuiToggleButton value="facilities">Facilities ({bFacilities.length})</MuiToggleButton>
                <MuiToggleButton value="reservations">Reservations ({bBookings.length})</MuiToggleButton>
                <MuiToggleButton value="services">Services ({bServices.length})</MuiToggleButton>
                <MuiToggleButton value="requests">Service Requests ({bRequests.length})</MuiToggleButton>
              </MuiToggleButtonGroup>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-none sm:w-60">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                <input
                  value={amenitySearch}
                  onChange={(e) => setAmenitySearch(e.target.value)}
                  placeholder={`Search ${amenitySub}...`}
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]/40 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              {amenitySub === "facilities" && (
                <Link href="/facilities"><Button variant="primary" size="xs"><Plus className="h-4 w-4" /> Manage Facilities</Button></Link>
              )}
              {amenitySub === "services" && (
                <Link href="/services"><Button variant="primary" size="xs"><Plus className="h-4 w-4" /> Add Service</Button></Link>
              )}
              {amenitySub === "requests" && (
                <Link href="/service-requests"><Button variant="primary" size="xs"><Plus className="h-4 w-4" /> Create Request</Button></Link>
              )}
            </div>
          </div>

          {amenitySub === "facilities" && (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredFacilities.map((f) => (
                <div key={f.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/25 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold">{f.name}</span>
                    <StatusBadge status={f.status} />
                  </div>
                  <Badge tone="info">{f.type}</Badge>
                  <p className="text-sm text-[var(--fg-muted)]">{f.description}</p>
                  <div className="pt-1 text-[13px] font-medium tabular-nums">
                    {f.rateAmount === 0 ? "Free for Residents" : `${formatJPY(f.rateAmount)} / ${f.ratePeriod}`} · Cap {f.minPeople}–{f.maxPeople}
                  </div>
                </div>
              ))}
            </div>
          )}

          {amenitySub === "reservations" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">Facility</th>
                    <th className="py-3 pr-4 font-medium">Resident</th>
                    <th className="py-3 pr-4 font-medium">Date & Time</th>
                    <th className="py-3 pr-4 font-medium">Total</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredBookings.map((bk) => {
                    const fac = bFacilities.find((f) => f.id === bk.facilityId);
                    return (
                      <tr key={bk.id} className="hover:bg-[var(--surface-subtle)]/40">
                        <td className="py-3 pr-4 font-medium">{fac?.name ?? "Facility"}</td>
                        <td className="py-3 pr-4">{bk.tenantName} (Unit {bk.unitNumber})</td>
                        <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{formatDate(bk.date, locale)} · {bk.timeSlot}</td>
                        <td className="py-3 pr-4 font-semibold tabular-nums">{formatJPY(bk.totalAmount)}</td>
                        <td className="py-3 pr-4"><StatusBadge status={bk.status} /></td>
                        <td className="py-3 text-right">
                          {bk.status === "Pending" && (
                            <Button
                              size="xs"
                              variant="primary"
                              onClick={() => {
                                updateBookingStatus(bk.id, "Confirmed");
                                toast.success("Booking confirmed");
                              }}
                            >
                              Confirm
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {amenitySub === "services" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">Service</th>
                    <th className="py-3 pr-4 font-medium">Kind</th>
                    <th className="py-3 pr-4 font-medium">Category</th>
                    <th className="py-3 pr-4 font-medium">Rate</th>
                    <th className="py-3 pr-4 font-medium">Scope</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredServices.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="py-3 pr-4 font-medium">{s.name}</td>
                      <td className="py-3 pr-4"><Badge tone={s.serviceKind === "Concierge Service" ? "accent" : "neutral"}>{s.serviceKind}</Badge></td>
                      <td className="py-3 pr-4">{s.category}</td>
                      <td className="py-3 pr-4 font-semibold tabular-nums">{s.billingType === "Free" ? "Free" : formatJPY(s.amount)}</td>
                      <td className="py-3 pr-4 text-[var(--fg-muted)]">{s.unitTypeScope} · {s.ownershipTypeScope}</td>
                      <td className="py-3"><StatusBadge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {amenitySub === "requests" && (
            filteredRequests.length === 0 ? (
              <EmptyState icon={<ConciergeBell className="h-8 w-8" />} title="No service requests yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                      <th className="py-3 pr-4 font-medium">Code</th>
                      <th className="py-3 pr-4 font-medium">Service</th>
                      <th className="py-3 pr-4 font-medium">Resident</th>
                      <th className="py-3 pr-4 font-medium">Type</th>
                      <th className="py-3 pr-4 font-medium">Total</th>
                      <th className="py-3 pr-4 font-medium">Status</th>
                      <th className="py-3 text-right font-medium">Workflow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredRequests.map((r) => (
                      <tr key={r.id} className="hover:bg-[var(--surface-subtle)]/40">
                        <td className="py-3 pr-4 font-mono text-[13px]">{r.code}</td>
                        <td className="py-3 pr-4 font-medium">{r.serviceName}</td>
                        <td className="py-3 pr-4">{r.tenantName} (Unit {r.unitNumber})</td>
                        <td className="py-3 pr-4"><Badge>{r.requestType}</Badge></td>
                        <td className="py-3 pr-4 font-semibold tabular-nums">{formatJPY(r.totalAmount)}</td>
                        <td className="py-3 pr-4"><StatusBadge status={r.status} /></td>
                        <td className="py-3 text-right">
                          <Select
                            value={r.status}
                            onChange={(e) => {
                              updateServiceRequestStatus(r.id, e.target.value as ServiceRequestItem["status"]);
                              toast.success(`Updated ${r.code}`);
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
              </div>
            )
          )}
        </Card>
      )}

      {/* ===================== TAB 5: FILES & DOCS ===================== */}
      {activeTab === "files" && (
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                <input
                  value={fileSearch}
                  onChange={(e) => setFileSearch(e.target.value)}
                  placeholder="Search files or blueprints..."
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]/40 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <Select value={fileCategory} onChange={(e) => setFileCategory(e.target.value)} className="w-44">
                <option value="All">All Categories</option>
                {["Picture", "Drawing", "Catalog", "Contract", "Invoice", "Report"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <Button variant="primary" size="xs" onClick={() => setUploadFileOpen(true)}>
              <Plus className="h-4 w-4" /> Upload File
            </Button>
          </div>

          {filteredFiles.length === 0 ? (
            <EmptyState icon={<FolderOpen className="h-8 w-8" />} title="No files found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                    <th className="py-3 pr-4 font-medium">File</th>
                    <th className="py-3 pr-4 font-medium">Category</th>
                    <th className="py-3 pr-4 font-medium">Size</th>
                    <th className="py-3 pr-4 font-medium">Visibility</th>
                    <th className="py-3 pr-4 font-medium">Uploaded</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredFiles.map((fl) => (
                    <tr key={fl.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 text-[var(--accent)] shrink-0" />
                          <div>
                            <div className="font-medium">{fl.title}</div>
                            <div className="text-[13px] font-mono text-[var(--fg-subtle)]">{fl.fileName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4"><Badge>{fl.category}</Badge></td>
                      <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{fl.sizeKb} KB</td>
                      <td className="py-3 pr-4">
                        {fl.visibleToTenants ? <Badge tone="info">Tenant Visible</Badge> : fl.confidential ? <Badge tone="warning">Confidential</Badge> : <Badge>Staff Only</Badge>}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-[var(--fg-muted)]">{formatDate(fl.uploadedAt, locale)}</td>
                      <td className="py-3"><StatusBadge status={fl.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ==================== STAY-IN-CONTEXT MODALS ==================== */}

      {/* Inline Edit Building 4-Step Wizard */}
      <WizardModal
        open={editBldOpen}
        onClose={() => setEditBldOpen(false)}
        mode="edit"
        title={`Edit Building — ${building.name}`}
        subtitle="Changes apply immediately without leaving the building workspace"
        submitLabel="Save Building"
        onSubmit={() => {
          updateBuilding({ ...building, ...bldForm });
          toast.success(`Saved changes to "${bldForm.name}"`);
          setEditBldOpen(false);
        }}
        steps={[
          { id: "basic", title: "Basic & Policies" },
          { id: "location", title: "Location & Contact" },
          { id: "amenities", title: "Amenities" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FieldLabel label="Building Name" required>
                    <Input value={bldForm.name} onChange={(e) => setBldForm((f) => ({ ...f, name: e.target.value, slug: slugify(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Status" required>
                    <Select value={bldForm.status} onChange={(e) => setBldForm((f) => ({ ...f, status: e.target.value as Building["status"] }))}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Under Maintenance">Under Maintenance</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Type" required>
                    <Select value={bldForm.type} onChange={(e) => setBldForm((f) => ({ ...f, type: e.target.value as Building["type"] }))}>
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Mixed Use">Mixed Use</option>
                      <option value="Industrial">Industrial</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Floors">
                    <Input type="number" min={1} value={bldForm.floors} onChange={(e) => setBldForm((f) => ({ ...f, floors: Number(e.target.value) }))} />
                  </FieldLabel>
                </div>
                <FieldLabel label="Description">
                  <Textarea rows={2} value={bldForm.description} onChange={(e) => setBldForm((f) => ({ ...f, description: e.target.value }))} />
                </FieldLabel>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3.5 space-y-2">
                  <div className="text-sm font-semibold">Policies</div>
                  <div className="flex flex-col gap-1.5">
                    <Checkbox checked={bldForm.policies.requireVisitorApproval} onChange={(v) => setBldForm((f) => ({ ...f, policies: { ...f.policies, requireVisitorApproval: v } }))} label="Require admin approval for visitor passes" />
                    <Checkbox checked={bldForm.policies.enableFamilyAccounts} onChange={(v) => setBldForm((f) => ({ ...f, policies: { ...f.policies, enableFamilyAccounts: v } }))} label="Enable family member resident portal accounts" />
                    <Checkbox checked={bldForm.policies.petsAllowed} onChange={(v) => setBldForm((f) => ({ ...f, policies: { ...f.policies, petsAllowed: v } }))} label="Pets allowed on premises" />
                  </div>
                </div>
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <FieldLabel label="Street Address" className="sm:col-span-2">
                  <Input value={bldForm.address} onChange={(e) => setBldForm((f) => ({ ...f, address: e.target.value }))} />
                </FieldLabel>
                <FieldLabel label="City"><Input value={bldForm.city} onChange={(e) => setBldForm((f) => ({ ...f, city: e.target.value }))} /></FieldLabel>
                <FieldLabel label="State / Prefecture"><Input value={bldForm.state} onChange={(e) => setBldForm((f) => ({ ...f, state: e.target.value }))} /></FieldLabel>
                <FieldLabel label="Phone"><Input value={bldForm.phone} onChange={(e) => setBldForm((f) => ({ ...f, phone: e.target.value }))} /></FieldLabel>
                <FieldLabel label="Email"><Input value={bldForm.email} onChange={(e) => setBldForm((f) => ({ ...f, email: e.target.value }))} /></FieldLabel>
              </div>
            );
          }
          return (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {BUILDING_AMENITIES.map((a) => (
                <div key={a} className="rounded-xl border border-[var(--border)] px-3 py-1.5">
                  <Checkbox
                    checked={bldForm.amenities.includes(a)}
                    onChange={() =>
                      setBldForm((f) => ({
                        ...f,
                        amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
                      }))
                    }
                    label={a}
                  />
                </div>
              ))}
            </div>
          );
        }}
      </WizardModal>

      {/* Inline Add Unit Modal */}
      <Modal
        open={addUnitOpen}
        onClose={() => setAddUnitOpen(false)}
        title={`Add Unit to ${building.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddUnitOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!unitForm.unitNumber.trim()) return toast.error("Unit number is required");
                addUnit({
                  buildingId: building.id,
                  ...unitForm,
                  amenities: ["Air Conditioning", "Internet"],
                });
                toast.success(`Added Unit ${unitForm.unitNumber} to ${building.name}`);
                setAddUnitOpen(false);
                setUnitForm((f) => ({ ...f, unitNumber: "", displayName: "" }));
              }}
            >
              Create Unit
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FieldLabel label="Unit Number" required>
            <Input value={unitForm.unitNumber} onChange={(e) => setUnitForm((f) => ({ ...f, unitNumber: e.target.value }))} placeholder="e.g., 502" />
          </FieldLabel>
          <FieldLabel label="Display Name">
            <Input value={unitForm.displayName} onChange={(e) => setUnitForm((f) => ({ ...f, displayName: e.target.value }))} placeholder="e.g., Park Suite" />
          </FieldLabel>
          <FieldLabel label="Unit Type" required>
            <Select value={unitForm.type} onChange={(e) => setUnitForm((f) => ({ ...f, type: e.target.value as Unit["type"] }))}>
              {["Apartment", "Condo", "Office", "Retail", "Parking", "Storage"].map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Designation">
            <Input value={unitForm.designation} onChange={(e) => setUnitForm((f) => ({ ...f, designation: e.target.value }))} placeholder="1LDK, 2LDK" />
          </FieldLabel>
          <FieldLabel label="Floor"><Input type="number" value={unitForm.floor} onChange={(e) => setUnitForm((f) => ({ ...f, floor: Number(e.target.value) }))} /></FieldLabel>
          <FieldLabel label="Size (m²)"><Input type="number" value={unitForm.sizeSqm} onChange={(e) => setUnitForm((f) => ({ ...f, sizeSqm: Number(e.target.value) }))} /></FieldLabel>
          <FieldLabel label="Ownership">
            <Select value={unitForm.ownershipType} onChange={(e) => setUnitForm((f) => ({ ...f, ownershipType: e.target.value as Unit["ownershipType"] }))}>
              <option value="Rented">Rented</option>
              <option value="Owned">Owned</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Monthly Rate (¥)"><Input type="number" min={0} value={unitForm.rentAmount} onChange={(e) => setUnitForm((f) => ({ ...f, rentAmount: Number(e.target.value) }))} /></FieldLabel>
        </div>
      </Modal>

      {/* Inline Add Staff Modal */}
      <Modal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title={`Add Staff Member — ${building.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setStaffModalOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!staffForm.name.trim() || !staffForm.email.trim()) return toast.error("Name and Email are required");
                setStaffList((prev) => [
                  {
                    id: `st-${Date.now()}`,
                    name: staffForm.name.trim(),
                    email: staffForm.email.trim(),
                    phone: staffForm.phone.trim() || "—",
                    role: staffForm.role,
                    status: staffForm.active ? "Active" : "Inactive",
                  },
                  ...prev,
                ]);
                toast.success(`Added ${staffForm.name} to ${building.name}`);
                setStaffModalOpen(false);
                setStaffForm({ name: "", email: "", phone: "", role: "Maintenance Crew", active: true });
              }}
            >
              Add Staff
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FieldLabel label="Full Name" required>
            <Input value={staffForm.name} onChange={(e) => setStaffForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Mika Ito" />
          </FieldLabel>
          <FieldLabel label="Email Address" required>
            <Input type="email" value={staffForm.email} onChange={(e) => setStaffForm((f) => ({ ...f, email: e.target.value }))} placeholder="staff@sora-bms.com" />
          </FieldLabel>
          <FieldLabel label="Phone">
            <Input value={staffForm.phone} onChange={(e) => setStaffForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+81 90-0000-0000" />
          </FieldLabel>
          <FieldLabel label="Role" required>
            <Select value={staffForm.role} onChange={(e) => setStaffForm((f) => ({ ...f, role: e.target.value as BuildingStaffMember["role"] }))}>
              <option value="Administrator">Administrator</option>
              <option value="Maintenance Crew">Maintenance Crew</option>
              <option value="Concierge">Concierge</option>
              <option value="IoT Integrator">IoT Integrator</option>
            </Select>
          </FieldLabel>
          <div className="sm:col-span-2">
            <Checkbox checked={staffForm.active} onChange={(v) => setStaffForm((f) => ({ ...f, active: v }))} label="Active (User can access the system)" />
          </div>
        </div>
      </Modal>

      {/* Inline Issue Visitor Pass Modal */}
      <Modal
        open={issuePassOpen}
        onClose={() => setIssuePassOpen(false)}
        title={`Issue Visitor Pass — ${building.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setIssuePassOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!passForm.visitorName.trim()) return toast.error("Visitor name is required");
                const host = bTenants.find((t) => t.id === passForm.tenantId) ?? bTenants[0];
                const u = bUnits.find((x) => x.id === host?.unitId);
                addVisitorPass({
                  buildingId: building.id,
                  tenantId: host?.id ?? "",
                  unitNumber: u?.unitNumber ?? "101",
                  visitorName: passForm.visitorName.trim(),
                  visitorPhone: passForm.visitorPhone.trim() || "—",
                  purpose: passForm.purpose,
                  validFrom: passForm.validFrom,
                  validUntil: passForm.validUntil,
                  status: "Approved",
                });
                toast.success(`Issued pass for ${passForm.visitorName}`);
                setIssuePassOpen(false);
                setPassForm((f) => ({ ...f, visitorName: "", visitorPhone: "" }));
              }}
            >
              Issue Pass
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FieldLabel label="Host Tenant" required className="sm:col-span-2">
            <Select value={passForm.tenantId} onChange={(e) => setPassForm((f) => ({ ...f, tenantId: e.target.value }))}>
              {bTenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="Visitor Name" required>
            <Input value={passForm.visitorName} onChange={(e) => setPassForm((f) => ({ ...f, visitorName: e.target.value }))} placeholder="e.g., Kenji Sato" />
          </FieldLabel>
          <FieldLabel label="Visitor Phone">
            <Input value={passForm.visitorPhone} onChange={(e) => setPassForm((f) => ({ ...f, visitorPhone: e.target.value }))} placeholder="+81 90-0000-0000" />
          </FieldLabel>
          <FieldLabel label="Purpose" required>
            <Select value={passForm.purpose} onChange={(e) => setPassForm((f) => ({ ...f, purpose: e.target.value as VisitorPass["purpose"] }))}>
              <option value="Personal Visit">Personal Visit</option>
              <option value="Delivery">Delivery</option>
              <option value="Contractor">Contractor</option>
              <option value="Family">Family</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Valid From">
            <Input value={passForm.validFrom} onChange={(e) => setPassForm((f) => ({ ...f, validFrom: e.target.value }))} />
          </FieldLabel>
        </div>
      </Modal>

      {/* Inline Upload File Modal */}
      <Modal
        open={uploadFileOpen}
        onClose={() => setUploadFileOpen(false)}
        title={`Upload Document — ${building.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploadFileOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!fileForm.title.trim()) return toast.error("File title is required");
                addFile({
                  buildingId: building.id,
                  title: fileForm.title.trim(),
                  fileName: fileForm.fileName.trim() || `${slugify(fileForm.title)}.pdf`,
                  category: fileForm.category,
                  sizeKb: 420,
                  status: "Active",
                  uploadedBy: "Kenji Takahashi",
                  visibleToTenants: fileForm.visibleToTenants,
                  confidential: fileForm.confidential,
                  tags: [building.slug],
                });
                toast.success(`Uploaded "${fileForm.title}"`);
                setUploadFileOpen(false);
                setFileForm({ title: "", fileName: "", category: "Contract", visibleToTenants: false, confidential: false });
              }}
            >
              Upload
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FieldLabel label="Document Title" required>
            <Input value={fileForm.title} onChange={(e) => setFileForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., 2027 Fire Safety Certificate" />
          </FieldLabel>
          <FieldLabel label="Category" required>
            <Select value={fileForm.category} onChange={(e) => setFileForm((f) => ({ ...f, category: e.target.value as LibraryFile["category"] }))}>
              {["Picture", "Drawing", "Catalog", "Contract", "Invoice", "Report"].map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </FieldLabel>
          <div className="flex flex-wrap gap-4">
            <Checkbox checked={fileForm.visibleToTenants} onChange={(v) => setFileForm((f) => ({ ...f, visibleToTenants: v }))} label="Visible to Tenants" />
            <Checkbox checked={fileForm.confidential} onChange={(v) => setFileForm((f) => ({ ...f, confidential: v }))} label="Confidential" />
          </div>
        </div>
      </Modal>

      {/* QR Code Preview Modal */}
      <Modal
        open={Boolean(qrPass)}
        onClose={() => setQrPass(null)}
        title="Visitor Pass QR Code"
        subtitle="Scan this code at the building entry point"
        maxWidth="max-w-sm"
        footer={<Button variant="primary" className="ml-auto" onClick={() => setQrPass(null)}>Close</Button>}
      >
        {qrPass && (
          <div className="flex flex-col items-center py-4 text-center space-y-3">
            <div className="flex h-40 w-40 items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface-subtle)]">
              <QrCode className="h-24 w-24 text-[var(--fg)]" />
            </div>
            <div>
              <div className="text-base font-semibold">{qrPass.visitorName}</div>
              <div className="font-mono text-sm text-[var(--accent)]">{qrPass.code}</div>
              <div className="mt-1 text-[13px] text-[var(--fg-muted)]">
                Unit {qrPass.unitNumber} · {qrPass.validFrom} → {qrPass.validUntil}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
