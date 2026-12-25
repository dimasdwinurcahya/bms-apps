"use client";

import React, { useMemo, useState } from "react";
import { Copy, FileText, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  LEASE_TEMPLATE_VARIABLE_GROUPS,
  LeaseAgreement,
  LeaseTemplate,
} from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  Switch,
  TabBar,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

const LEASE_TYPES: LeaseTemplate["leaseType"][] = [
  "Short-term Lease",
  "Long-term Lease",
  "Commercial Lease",
  "Student Lease",
  "Vacation Rental",
  "Ownership Agreement",
];

export default function LeasesPage() {
  const {
    locale,
    buildings,
    units,
    tenants,
    leaseTemplates,
    leaseAgreements,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addLeaseTemplate,
    addLeaseAgreement,
    updateLeaseStatus,
  } = useAppStore();

  const [tab, setTab] = useState("agreements");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  // Agreement Wizard
  const [agOpen, setAgOpen] = useState(false);
  const [leaseConfirm, setLeaseConfirm] = useState<{
    lease: LeaseAgreement;
    nextStatus: LeaseAgreement["status"];
    title: string;
    description: string;
    confirmLabel: string;
  } | null>(null);
  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [agForm, setAgForm] = useState({
    buildingId: defaultBuilding,
    templateId: "",
    unitId: units[0]?.id ?? "",
    tenantId: tenants[0]?.id ?? "",
    type: "Long-term Lease" as LeaseAgreement["type"],
    startDate: "2027-01-01",
    endDate: "2028-12-31",
    renewalClause: true,
    monthlyRent: 300000,
    securityDeposit: 300000,
    maintenanceFee: 18000,
    parkingFee: 0,
    paymentDueDay: 27,
    paymentMethod: "Bank Transfer" as LeaseAgreement["paymentMethod"],
    maxOccupants: 2,
    petsAllowed: false,
    smokingAllowed: false,
    signingMethod: "Digital Signing" as LeaseAgreement["signingMethod"],
    requireTenantSig: true,
    requireLandlordSig: true,
    requireWitnessSig: false,
    specialTerms: "",
  });

  // Template Wizard
  const [tplOpen, setTplOpen] = useState(false);
  const [varSearch, setVarSearch] = useState("");
  const [newClause, setNewClause] = useState("");
  const [tplForm, setTplForm] = useState({
    name: "",
    description: "",
    leaseType: "Long-term Lease" as LeaseTemplate["leaseType"],
    scope: "Company-wide" as LeaseTemplate["scope"],
    version: "1.0",
    content: "RESIDENTIAL LEASE AGREEMENT\n\nBetween {{company.legal_name}} and {{tenant.full_name}} for {{building.name}} Unit {{unit.number}}.",
    effectiveFrom: "2026-12-19",
    effectiveUntil: "",
    requiredClauses: ["Quiet hours 22:00–07:00"],
    active: true,
  });

  const scopedAgreements = filterByBuilding(leaseAgreements);
  const filteredAgreements = useMemo(
    () =>
      scopedAgreements.filter((a) => {
        const tenantName = tenants.find((t) => t.id === a.tenantId)?.name ?? "";
        const unitNum = units.find((u) => u.id === a.unitId)?.unitNumber ?? "";
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          a.leaseNumber.toLowerCase().includes(q) ||
          tenantName.toLowerCase().includes(q) ||
          unitNum.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || a.status === statusFilter;
        return matchesQ && matchesStatus;
      }),
    [scopedAgreements, tenants, units, search, statusFilter]
  );

  const filteredTemplates = useMemo(
    () =>
      leaseTemplates.filter((lt) => {
        const q = search.toLowerCase();
        const matchesQ = !q || lt.name.toLowerCase().includes(q) || lt.description.toLowerCase().includes(q);
        const matchesType = typeFilter === "All" || lt.leaseType === typeFilter;
        return matchesQ && matchesType;
      }),
    [leaseTemplates, search, typeFilter]
  );

  const totalVars = LEASE_TEMPLATE_VARIABLE_GROUPS.reduce((s, g) => s + g.variables.length, 0);
  const usedVars = LEASE_TEMPLATE_VARIABLE_GROUPS.flatMap((g) => g.variables).filter((v) =>
    tplForm.content.includes(v)
  ).length;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Property & Residents" }, { label: "Lease Management" }]}
        title="Lease Management"
        description="Unified lease agreements and reusable 59-variable contract templates"
        actions={
          tab === "agreements" ? (
            <Button variant="primary" onClick={() => setAgOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Agreement
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setTplOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Template
            </Button>
          )
        }
      />

      <KpiStrip
        items={[
          { label: "Total Agreements", value: scopedAgreements.length },
          { label: "Active Leases", value: scopedAgreements.filter((a) => a.status === "Active").length, tone: "success" },
          { label: "Pending Signature", value: scopedAgreements.filter((a) => a.status === "Pending Signature").length, tone: "warning" },
          { label: "Monthly Rent Roll", value: formatJPY(scopedAgreements.filter((a) => a.status === "Active").reduce((s, a) => s + a.monthlyRent, 0)), tone: "info" },
          { label: "Active Templates", value: leaseTemplates.filter((t) => t.active).length },
        ]}
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "agreements", label: "Lease Agreements", count: scopedAgreements.length },
          { id: "templates", label: "Lease Templates", count: leaseTemplates.length },
        ]}
      />

      {tab === "agreements" ? (
        <>
          <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search lease number, tenant, or unit...">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
              <option value="All">All Statuses</option>
              {["Draft", "Pending Signature", "Signed", "Active", "Expired", "Terminated", "Cancelled"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </FilterToolbar>

          {filteredAgreements.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-8 w-8" />}
              title="No lease agreements found"
              action={<Button variant="primary" onClick={() => setAgOpen(true)}>Create Agreement</Button>}
            />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                    <th className="px-5 py-3.5">Lease #</th>
                    <th className="px-5 py-3.5">Tenant & Unit</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Term</th>
                    <th className="px-5 py-3.5">Monthly Rent</th>
                    <th className="px-5 py-3.5">Signing</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredAgreements.map((la) => {
                    const tn = tenants.find((t) => t.id === la.tenantId);
                    const un = units.find((u) => u.id === la.unitId);
                    return (
                      <tr key={la.id} className="hover:bg-[var(--surface-subtle)]/40">
                        <td className="px-5 py-3.5 font-mono text-[13px] font-medium">{la.leaseNumber}</td>
                        <td className="px-5 py-3.5">
                          <div className="font-medium">{tn?.name ?? "Unknown"}</div>
                          <div className="text-[13px] text-[var(--fg-subtle)]">
                            {getBuildingName(la.buildingId)} · Unit {un?.unitNumber ?? "—"}
                          </div>
                        </td>
                        <td className="px-5 py-3.5"><Badge>{la.type}</Badge></td>
                        <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)] whitespace-nowrap">
                          {formatDate(la.startDate, locale)} → {formatDate(la.endDate, locale)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold tabular-nums whitespace-nowrap">{formatJPY(la.monthlyRent)}</td>
                        <td className="px-5 py-3.5 text-[var(--fg-muted)] whitespace-nowrap">{la.signingMethod}</td>
                        <td className="px-5 py-3.5 whitespace-nowrap"><StatusBadge status={la.status} /></td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {la.status === "Pending Signature" && (
                            <Button
                              size="xs"
                              variant="primary"
                              onClick={() =>
                                setLeaseConfirm({
                                  lease: la,
                                  nextStatus: "Active",
                                  title: "Activate Lease Agreement?",
                                  description: `Activate lease ${la.leaseNumber} for ${tn?.name ?? "this tenant"} (${formatJPY(la.monthlyRent)}/mo)?`,
                                  confirmLabel: "Activate Lease",
                                })
                              }
                            >
                              Activate
                            </Button>
                          )}
                          {la.status === "Draft" && (
                            <Button
                              size="xs"
                              variant="secondary"
                              onClick={() =>
                                setLeaseConfirm({
                                  lease: la,
                                  nextStatus: "Pending Signature",
                                  title: "Send Lease for Signature?",
                                  description: `Send ${la.leaseNumber} to ${tn?.name ?? "the tenant"} via ${la.signingMethod}?`,
                                  confirmLabel: "Send for Signing",
                                })
                              }
                            >
                              Send for Signing
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </>
      ) : (
        <>
          <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search templates...">
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-48">
              <option value="All">All Lease Types</option>
              {LEASE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </FilterToolbar>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredTemplates.map((lt) => (
              <Card key={lt.id} className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{lt.name}</div>
                    <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{lt.description}</p>
                  </div>
                  <StatusBadge status={lt.active ? "Active" : "Inactive"} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="accent">{lt.leaseType}</Badge>
                  <Badge>{lt.scope}</Badge>
                  <Badge>v{lt.version}</Badge>
                  <Badge>{lt.requiredClauses.length} clauses</Badge>
                </div>
                <div className="rounded bg-[var(--surface-subtle)] p-2.5 font-mono text-[13px] text-[var(--fg-muted)] line-clamp-3 whitespace-pre-wrap">
                  {lt.content}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(leaseConfirm)}
        onClose={() => setLeaseConfirm(null)}
        title={leaseConfirm?.title ?? ""}
        description={leaseConfirm?.description ?? ""}
        confirmLabel={leaseConfirm?.confirmLabel ?? "Confirm"}
        onConfirm={async () => {
          if (!leaseConfirm) return;
          const ok = await updateLeaseStatus(leaseConfirm.lease.id, leaseConfirm.nextStatus);
          if (ok) {
            toast.success(
              leaseConfirm.nextStatus === "Active"
                ? `Activated ${leaseConfirm.lease.leaseNumber}`
                : `Sent ${leaseConfirm.lease.leaseNumber} for signature`
            );
          }
        }}
      />

      {/* 4-Step Create Lease Agreement Wizard */}
      <WizardModal
        open={agOpen}
        onClose={() => setAgOpen(false)}
        title="Create Lease Agreement"
        subtitle="Configure lease parties, rental fees, deposits, and signing method."
        submitLabel="Create Agreement"
        onSaveDraft={() => {
          addLeaseAgreement({
            buildingId: agForm.buildingId,
            unitId: agForm.unitId,
            tenantId: agForm.tenantId,
            templateId: agForm.templateId || undefined,
            type: agForm.type,
            startDate: agForm.startDate,
            endDate: agForm.endDate,
            renewalClause: agForm.renewalClause,
            monthlyRent: agForm.monthlyRent,
            securityDeposit: agForm.securityDeposit,
            maintenanceFee: agForm.maintenanceFee,
            parkingFee: agForm.parkingFee,
            paymentDueDay: agForm.paymentDueDay,
            paymentMethod: agForm.paymentMethod,
            maxOccupants: agForm.maxOccupants,
            petsAllowed: agForm.petsAllowed,
            smokingAllowed: agForm.smokingAllowed,
            signingMethod: agForm.signingMethod,
            status: "Draft",
            specialTerms: agForm.specialTerms,
          });
          toast.success("Saved lease agreement as Draft");
          setAgOpen(false);
        }}
        onSubmit={() => {
          addLeaseAgreement({
            buildingId: agForm.buildingId,
            unitId: agForm.unitId,
            tenantId: agForm.tenantId,
            templateId: agForm.templateId || undefined,
            type: agForm.type,
            startDate: agForm.startDate,
            endDate: agForm.endDate,
            renewalClause: agForm.renewalClause,
            monthlyRent: agForm.monthlyRent,
            securityDeposit: agForm.securityDeposit,
            maintenanceFee: agForm.maintenanceFee,
            parkingFee: agForm.parkingFee,
            paymentDueDay: agForm.paymentDueDay,
            paymentMethod: agForm.paymentMethod,
            maxOccupants: agForm.maxOccupants,
            petsAllowed: agForm.petsAllowed,
            smokingAllowed: agForm.smokingAllowed,
            signingMethod: agForm.signingMethod,
            status: agForm.signingMethod === "No Signing Required" ? "Active" : "Pending Signature",
            specialTerms: agForm.specialTerms,
          });
          toast.success("Lease agreement created");
          setAgOpen(false);
        }}
        steps={[
          { id: "tpl", title: "Select Template" },
          {
            id: "parties",
            title: "Parties & Dates",
            validate: () => {
              if (!agForm.unitId || !agForm.tenantId || !agForm.startDate || !agForm.endDate) {
                toast.error("Please select Unit, Tenant, Start Date, and End Date");
                return false;
              }
              return true;
            },
          },
          { id: "finance", title: "Financial Terms" },
          { id: "signing", title: "Signing & Summary" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3">
                <FieldLabel label="Building" required>
                  <Select value={agForm.buildingId} onChange={(e) => setAgForm((f) => ({ ...f, buildingId: e.target.value }))}>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Lease Template" hint="Optional — leave blank to start fresh">
                  <Select value={agForm.templateId} onChange={(e) => setAgForm((f) => ({ ...f, templateId: e.target.value }))}>
                    <option value="">Start with a blank agreement</option>
                    {leaseTemplates.map((lt) => (
                      <option key={lt.id} value={lt.id}>{lt.name} (v{lt.version})</option>
                    ))}
                  </Select>
                </FieldLabel>
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Unit" required>
                  <Select value={agForm.unitId} onChange={(e) => setAgForm((f) => ({ ...f, unitId: e.target.value }))}>
                    {units.filter((u) => u.buildingId === agForm.buildingId).map((u) => (
                      <option key={u.id} value={u.id}>Unit {u.unitNumber} ({u.designation})</option>
                    ))}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Tenant" required>
                  <Select value={agForm.tenantId} onChange={(e) => setAgForm((f) => ({ ...f, tenantId: e.target.value }))}>
                    {tenants.filter((t) => t.buildingId === agForm.buildingId).map((t) => (
                      <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
                    ))}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Lease Type" required>
                  <Select value={agForm.type} onChange={(e) => setAgForm((f) => ({ ...f, type: e.target.value as LeaseAgreement["type"] }))}>
                    {LEASE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Lease Number" hint="Auto-generated">
                  <Input disabled value="LSE-2026-AUTO" />
                </FieldLabel>
                <FieldLabel label="Start Date" required>
                  <Input type="date" value={agForm.startDate} onChange={(e) => setAgForm((f) => ({ ...f, startDate: e.target.value }))} />
                </FieldLabel>
                <FieldLabel label="End Date" required>
                  <Input type="date" value={agForm.endDate} onChange={(e) => setAgForm((f) => ({ ...f, endDate: e.target.value }))} />
                </FieldLabel>
                <div className="sm:col-span-2 pt-1">
                  <Checkbox checked={agForm.renewalClause} onChange={(v) => setAgForm((f) => ({ ...f, renewalClause: v }))} label="Include automatic renewal clause" />
                </div>
              </div>
            );
          }
          if (step === 2) {
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Monthly Rent (¥)" required>
                    <Input type="number" min={0} value={agForm.monthlyRent} onChange={(e) => setAgForm((f) => ({ ...f, monthlyRent: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Security Deposit (¥)" required>
                    <Input type="number" min={0} value={agForm.securityDeposit} onChange={(e) => setAgForm((f) => ({ ...f, securityDeposit: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Maintenance Fee (¥)">
                    <Input type="number" min={0} value={agForm.maintenanceFee} onChange={(e) => setAgForm((f) => ({ ...f, maintenanceFee: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Parking Fee (¥)">
                    <Input type="number" min={0} value={agForm.parkingFee} onChange={(e) => setAgForm((f) => ({ ...f, parkingFee: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Payment Due Day">
                    <Select value={String(agForm.paymentDueDay)} onChange={(e) => setAgForm((f) => ({ ...f, paymentDueDay: Number(e.target.value) }))}>
                      {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>Day {d} of each month</option>
                      ))}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Payment Method">
                    <Select value={agForm.paymentMethod} onChange={(e) => setAgForm((f) => ({ ...f, paymentMethod: e.target.value as LeaseAgreement["paymentMethod"] }))}>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Cash">Cash</option>
                      <option value="Other">Other</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Max Occupants">
                    <Input type="number" min={1} value={agForm.maxOccupants} onChange={(e) => setAgForm((f) => ({ ...f, maxOccupants: Number(e.target.value) }))} />
                  </FieldLabel>
                </div>
                <div className="flex flex-wrap gap-5 pt-1">
                  <Checkbox checked={agForm.petsAllowed} onChange={(v) => setAgForm((f) => ({ ...f, petsAllowed: v }))} label="Pets Allowed" />
                  <Checkbox checked={agForm.smokingAllowed} onChange={(v) => setAgForm((f) => ({ ...f, smokingAllowed: v }))} label="Smoking Allowed" />
                </div>
                <FieldLabel label="Special Terms">
                  <Textarea rows={2} value={agForm.specialTerms} onChange={(e) => setAgForm((f) => ({ ...f, specialTerms: e.target.value }))} placeholder="Any custom lease clauses..." />
                </FieldLabel>
              </div>
            );
          }
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(["Digital Signing", "Upload Pre-Signed PDF", "No Signing Required"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAgForm((f) => ({ ...f, signingMethod: mode }))}
                    className={`rounded-2xl border p-3 text-left text-sm transition-colors cursor-pointer ${
                      agForm.signingMethod === mode
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <div className="font-semibold text-[var(--fg)]">{mode}</div>
                    <div className="mt-0.5 text-[13px] text-[var(--fg-muted)]">
                      {mode === "Digital Signing" && "Collect e-signatures online"}
                      {mode === "Upload Pre-Signed PDF" && "Attach offline executed PDF"}
                      {mode === "No Signing Required" && "Activate immediately"}
                    </div>
                  </button>
                ))}
              </div>

              {agForm.signingMethod === "Digital Signing" && (
                <div className="rounded-xl border border-[var(--border)] p-3 flex flex-wrap gap-5">
                  <Checkbox checked={agForm.requireTenantSig} onChange={(v) => setAgForm((f) => ({ ...f, requireTenantSig: v }))} label="Require Tenant Signature" />
                  <Checkbox checked={agForm.requireLandlordSig} onChange={(v) => setAgForm((f) => ({ ...f, requireLandlordSig: v }))} label="Require Landlord Signature" />
                  <Checkbox checked={agForm.requireWitnessSig} onChange={(v) => setAgForm((f) => ({ ...f, requireWitnessSig: v }))} label="Require Witness Signature" />
                </div>
              )}

              {/* Properly formatted summary (fixes raw `short term` bug) */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-5 text-sm space-y-1.5">
                <div className="font-semibold">Agreement Summary</div>
                <div className="grid grid-cols-2 gap-2 text-[13px]">
                  <span className="text-[var(--fg-subtle)]">Lease Type:</span>
                  <span className="font-medium">{agForm.type}</span>
                  <span className="text-[var(--fg-subtle)]">Monthly Rent:</span>
                  <span className="font-semibold tabular-nums">{formatJPY(agForm.monthlyRent)}</span>
                  <span className="text-[var(--fg-subtle)]">Term:</span>
                  <span className="tabular-nums">{formatDate(agForm.startDate, locale)} → {formatDate(agForm.endDate, locale)}</span>
                  <span className="text-[var(--fg-subtle)]">Payment Method:</span>
                  <span>{agForm.paymentMethod}</span>
                </div>
              </div>
            </div>
          );
        }}
      </WizardModal>

      {/* 4-Step Lease Template Wizard with 59 Properly Capitalized Variables */}
      <WizardModal
        open={tplOpen}
        onClose={() => setTplOpen(false)}
        title="Create Lease Template"
        subtitle="Includes all 59 dynamic variables across 8 properly capitalized groups"
        submitLabel="Save Template"
        maxWidth="max-w-4xl"
        onSubmit={() => {
          addLeaseTemplate({
            name: tplForm.name,
            description: tplForm.description,
            leaseType: tplForm.leaseType,
            scope: tplForm.scope,
            version: tplForm.version,
            content: tplForm.content,
            effectiveFrom: tplForm.effectiveFrom,
            effectiveUntil: tplForm.effectiveUntil || undefined,
            requiredClauses: tplForm.requiredClauses,
            active: tplForm.active,
          });
          toast.success(`Saved template "${tplForm.name}"`);
          setTplOpen(false);
        }}
        steps={[
          {
            id: "info",
            title: "Template Info",
            validate: () => {
              if (!tplForm.name.trim()) {
                toast.error("Template name is required");
                return false;
              }
              return true;
            },
          },
          { id: "content", title: "Content & Variables" },
          { id: "settings", title: "Settings & Clauses" },
          { id: "preview", title: "Preview & Save" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Template Name" required className="sm:col-span-2">
                  <Input value={tplForm.name} onChange={(e) => setTplForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Tokyo Fixed-Term Lease v2" />
                </FieldLabel>
                <FieldLabel label="Lease Type" required>
                  <Select value={tplForm.leaseType} onChange={(e) => setTplForm((f) => ({ ...f, leaseType: e.target.value as LeaseTemplate["leaseType"] }))}>
                    {LEASE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Scope" required>
                  <Select value={tplForm.scope} onChange={(e) => setTplForm((f) => ({ ...f, scope: e.target.value as LeaseTemplate["scope"] }))}>
                    <option value="Company-wide">Company-wide</option>
                    <option value="Building-specific">Building-specific</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Version" required>
                  <Input value={tplForm.version} onChange={(e) => setTplForm((f) => ({ ...f, version: e.target.value }))} />
                </FieldLabel>
                <FieldLabel label="Description" className="sm:col-span-2">
                  <Textarea rows={2} value={tplForm.description} onChange={(e) => setTplForm((f) => ({ ...f, description: e.target.value }))} />
                </FieldLabel>
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-2">
                  <FieldLabel label="Template Document Body" hint={`${usedVars} of ${totalVars} variables used`}>
                    <Textarea
                      rows={14}
                      className="font-mono text-[13px]"
                      value={tplForm.content}
                      onChange={(e) => setTplForm((f) => ({ ...f, content: e.target.value }))}
                    />
                  </FieldLabel>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-2.5 flex flex-col max-h-[340px]">
                  <div className="text-sm font-semibold">Available Variables ({totalVars})</div>
                  <div className="text-sm text-[var(--fg-subtle)] mb-2">
                    Click + to insert or Copy icon to copy
                  </div>
                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                    <Input
                      value={varSearch}
                      onChange={(e) => setVarSearch(e.target.value)}
                      placeholder="Search variables..."
                      className="h-7 pl-6 text-[13px]"
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {LEASE_TEMPLATE_VARIABLE_GROUPS.map((g) => {
                      const vars = g.variables.filter((v) => v.toLowerCase().includes(varSearch.toLowerCase()));
                      if (vars.length === 0) return null;
                      return (
                        <div key={g.group}>
                          <div className="mb-1 text-sm font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                            {g.group} ({vars.length})
                          </div>
                          <div className="space-y-1">
                            {vars.map((v) => (
                              <div key={v} className="flex items-center justify-between gap-1 rounded bg-[var(--surface)] px-2 py-1 text-[13px] font-mono">
                                <span className="truncate">{v}</span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    title="Insert variable"
                                    onClick={() => setTplForm((f) => ({ ...f, content: `${f.content} ${v}` }))}
                                    className="rounded p-0.5 text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Copy variable"
                                    onClick={() => {
                                      navigator.clipboard?.writeText(v);
                                      toast.success(`Copied ${v}`);
                                    }}
                                    className="rounded p-0.5 text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer"
                                  >
                                    <Copy className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          }
          if (step === 2) {
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Effective From">
                    <Input type="date" value={tplForm.effectiveFrom} onChange={(e) => setTplForm((f) => ({ ...f, effectiveFrom: e.target.value }))} />
                  </FieldLabel>
                  <FieldLabel label="Effective Until">
                    <Input type="date" value={tplForm.effectiveUntil} onChange={(e) => setTplForm((f) => ({ ...f, effectiveUntil: e.target.value }))} />
                  </FieldLabel>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-semibold">Required Clauses</div>
                  <div className="flex gap-2">
                    <Input
                      value={newClause}
                      onChange={(e) => setNewClause(e.target.value)}
                      placeholder="Add mandatory clause..."
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (!newClause.trim()) return;
                        setTplForm((f) => ({ ...f, requiredClauses: [...f.requiredClauses, newClause.trim()] }));
                        setNewClause("");
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="space-y-1">
                    {tplForm.requiredClauses.map((c, i) => (
                      <div key={i} className="flex items-center justify-between rounded border border-[var(--border)] px-2.5 py-1.5 text-sm">
                        <span>{c}</span>
                        <button
                          type="button"
                          onClick={() => setTplForm((f) => ({ ...f, requiredClauses: f.requiredClauses.filter((_, idx) => idx !== i) }))}
                          className="text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <Switch
                  checked={tplForm.active}
                  onChange={(v) => setTplForm((f) => ({ ...f, active: v }))}
                  label="Template Active"
                  description="Available immediately for new lease agreements"
                />
              </div>
            );
          }
          return (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge tone="accent">{tplForm.leaseType}</Badge>
                <Badge>{tplForm.scope}</Badge>
                <Badge>v{tplForm.version}</Badge>
                <StatusBadge status={tplForm.active ? "Active" : "Inactive"} />
              </div>
              <div className="font-semibold text-sm">{tplForm.name || "Untitled Template"}</div>
              <pre className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono text-[13px] whitespace-pre-wrap">
                {tplForm.content}
              </pre>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
