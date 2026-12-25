"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { calculateAge, formatDate, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  StatusBadge,
  TabBar,
} from "@/components/ui/primitives";

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale, tenants, units, visitorPasses, serviceRequests, invoices, getBuildingName } = useAppStore();
  const [tab, setTab] = useState("profile");

  const tenant = tenants.find((t) => t.id === id);
  if (!tenant) {
    return (
      <EmptyState
        title="Tenant not found"
        action={<Link href="/tenants"><Button variant="primary">Back to Tenants</Button></Link>}
      />
    );
  }

  const unit = units.find((u) => u.id === tenant.unitId);
  const age = calculateAge(tenant.birthDate);
  const tPasses = visitorPasses.filter((v) => v.tenantId === tenant.id);
  const tRequests = serviceRequests.filter((r) => r.tenantId === tenant.id);
  const tInvoices = invoices.filter((i) => i.tenantId === tenant.id);

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[
          { label: "Property & Residents" },
          { label: "Tenants", href: "/tenants" },
          { label: tenant.name },
        ]}
        title={tenant.name}
        description={`${getBuildingName(tenant.buildingId)} · Unit ${unit?.unitNumber ?? "—"} (Floor ${unit?.floor ?? "—"})`}
        actions={
          <Link href="/tenants">
            <Button variant="ghost">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
        }
      />

      <Card className="mb-4 p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-semibold text-[var(--accent)]">
            {tenant.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{tenant.name}</span>
              <StatusBadge status={tenant.status} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-sm text-[var(--fg-muted)]">
              <a href={`mailto:${tenant.email}`} className="flex items-center gap-1 hover:text-[var(--accent)]">
                <Mail className="h-4 w-4" /> {tenant.email}
              </a>
              <a href={`tel:${tenant.phone}`} className="flex items-center gap-1 hover:text-[var(--accent)]">
                <Phone className="h-4 w-4" /> {tenant.phone}
              </a>
            </div>
          </div>
        </div>
        <div className="text-right text-sm">
          <div className="text-[var(--fg-subtle)]">Deposit Paid</div>
          <div className="font-semibold tabular-nums">{formatJPY(tenant.depositPaid)}</div>
        </div>
      </Card>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "profile", label: "Profile" },
          { id: "family", label: "Family", count: tenant.familyMembers.length },
          { id: "pets", label: "Pets", count: tenant.pets.length },
          { id: "passes", label: "Visitor Passes", count: tPasses.length },
          { id: "services", label: "Services", count: tRequests.length },
          { id: "history", label: "Billing History", count: tInvoices.length },
        ]}
      />

      {tab === "profile" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="p-5 space-y-2.5 text-sm">
            <h2 className="font-semibold">Personal & Contact Information</h2>
            <dl className="grid grid-cols-2 gap-y-2">
              <dt className="text-[var(--fg-subtle)]">ID Number</dt>
              <dd className="font-mono">{tenant.idNumber}</dd>
              <dt className="text-[var(--fg-subtle)]">Gender</dt>
              <dd>{tenant.gender}</dd>
              <dt className="text-[var(--fg-subtle)]">Birth Date</dt>
              {/* Properly formatted date + natural age (no raw ISO timestamp!) */}
              <dd className="tabular-nums">
                {formatDate(tenant.birthDate, locale)} {age !== null ? `(${age} yrs)` : ""}
              </dd>
              <dt className="text-[var(--fg-subtle)]">Address</dt>
              <dd>{tenant.address}</dd>
              <dt className="text-[var(--fg-subtle)]">Postal Code</dt>
              <dd className="tabular-nums">{tenant.postalCode}</dd>
            </dl>
          </Card>

          <Card className="p-5 space-y-2.5 text-sm">
            <h2 className="font-semibold">Unit & Lease Details</h2>
            <dl className="grid grid-cols-2 gap-y-2">
              <dt className="text-[var(--fg-subtle)]">Building</dt>
              <dd>{getBuildingName(tenant.buildingId)}</dd>
              <dt className="text-[var(--fg-subtle)]">Assigned Unit</dt>
              <dd>
                {unit ? (
                  <Link href={`/units/${unit.id}`} className="font-medium text-[var(--accent)] hover:underline">
                    Unit {unit.unitNumber} ({unit.designation})
                  </Link>
                ) : "—"}
              </dd>
              <dt className="text-[var(--fg-subtle)]">Move-In Date</dt>
              <dd className="tabular-nums">{formatDate(tenant.moveInDate, locale)}</dd>
              <dt className="text-[var(--fg-subtle)]">Deposit Paid</dt>
              <dd className="tabular-nums font-medium">{formatJPY(tenant.depositPaid)}</dd>
              <dt className="text-[var(--fg-subtle)]">Notes</dt>
              <dd className="text-[var(--fg-muted)]">{tenant.notes || "—"}</dd>
            </dl>
          </Card>
        </div>
      )}

      {tab === "family" && (
        <Card className="divide-y divide-[var(--border)]">
          {tenant.familyMembers.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--fg-subtle)]">No family members registered.</div>
          ) : (
            tenant.familyMembers.map((fm, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-medium">{fm.name}</div>
                  <div className="text-[13px] text-[var(--fg-subtle)]">{fm.relation}</div>
                </div>
                <span className="tabular-nums text-[var(--fg-muted)]">{fm.phone}</span>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "pets" && (
        <Card className="divide-y divide-[var(--border)]">
          {tenant.pets.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--fg-subtle)]">No pets registered.</div>
          ) : (
            tenant.pets.map((p, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-[13px] text-[var(--fg-subtle)]">{p.breed}</div>
                </div>
                <Badge>{p.species}</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "passes" && (
        <Card className="divide-y divide-[var(--border)]">
          {tPasses.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--fg-subtle)]">No visitor passes issued.</div>
          ) : (
            tPasses.map((vp) => (
              <div key={vp.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-medium">{vp.visitorName} <span className="font-mono text-[13px] text-[var(--fg-subtle)]">({vp.code})</span></div>
                  <div className="text-[13px] text-[var(--fg-muted)]">{vp.purpose} · {vp.validFrom} → {vp.validUntil}</div>
                </div>
                <StatusBadge status={vp.status} />
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "services" && (
        <Card className="divide-y divide-[var(--border)]">
          {tRequests.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--fg-subtle)]">No service requests recorded.</div>
          ) : (
            tRequests.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-medium">{r.serviceName}</div>
                  <div className="text-[13px] text-[var(--fg-subtle)]">{r.code} · {formatJPY(r.totalAmount)}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "history" && (
        <Card className="divide-y divide-[var(--border)]">
          {tInvoices.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--fg-subtle)]">No invoices yet.</div>
          ) : (
            tInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-mono font-medium">{inv.invoiceNumber}</div>
                  <div className="text-[13px] text-[var(--fg-subtle)]">Due {formatDate(inv.dueDate, locale)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatJPY(inv.lineItems.reduce((s, li) => s + li.amount, 0))}</span>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
