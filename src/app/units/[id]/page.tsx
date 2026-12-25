"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { formatDate, formatJPY } from "@/lib/utils";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function UnitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale, units, tenants, leaseAgreements, workOrders, getBuildingName } = useAppStore();
  const unit = units.find((u) => u.id === id);

  if (!unit) {
    return (
      <EmptyState
        title="Unit not found"
        action={<Link href="/units"><Button variant="primary">Back to Units</Button></Link>}
      />
    );
  }

  const tenant = tenants.find((t) => t.unitId === unit.id);
  const lease = leaseAgreements.find((l) => l.unitId === unit.id);
  const unitOrders = workOrders.filter((w) => w.unitNumber === unit.unitNumber && w.buildingId === unit.buildingId);

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[
          { label: "Property & Residents" },
          { label: "Units", href: "/units" },
          { label: `Unit ${unit.unitNumber}` },
        ]}
        title={`Unit ${unit.unitNumber}${unit.displayName ? ` — ${unit.displayName}` : ""}`}
        description={`${getBuildingName(unit.buildingId)} · Floor ${unit.floor} · ${unit.designation} · ${unit.sizeSqm} m²`}
        actions={
          <Link href="/units">
            <Button variant="ghost">
              <ArrowLeft className="h-4 w-4" /> Back to Units
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Specifications</h2>
            <StatusBadge status={unit.status} />
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-[var(--fg-subtle)]">Building</dt>
            <dd className="font-medium">{getBuildingName(unit.buildingId)}</dd>
            <dt className="text-[var(--fg-subtle)]">Type</dt>
            <dd>{unit.type} ({unit.designation})</dd>
            <dt className="text-[var(--fg-subtle)]">Ownership</dt>
            <dd>{unit.ownershipType}</dd>
            <dt className="text-[var(--fg-subtle)]">Monthly Rate</dt>
            <dd className="font-semibold tabular-nums">{formatJPY(unit.rentAmount)}</dd>
            <dt className="text-[var(--fg-subtle)]">Area</dt>
            <dd className="tabular-nums">{unit.sizeSqm} m²</dd>
            <dt className="text-[var(--fg-subtle)]">Layout</dt>
            <dd>{unit.bedrooms}BR · {unit.bathrooms}BA · {unit.livingRooms}LR</dd>
          </dl>
          <div className="pt-2 border-t border-[var(--border)]">
            <div className="mb-1.5 text-[13px] text-[var(--fg-subtle)]">Amenities</div>
            <div className="flex flex-wrap gap-1">
              {unit.amenities.map((a) => (
                <Badge key={a}>{a}</Badge>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Current Resident & Lease</h2>
          {tenant ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <Link href={`/tenants/${tenant.id}`} className="font-semibold text-[var(--accent)] hover:underline">
                  {tenant.name}
                </Link>
                <StatusBadge status={tenant.status} />
              </div>
              <div className="text-[var(--fg-muted)]">{tenant.email} · {tenant.phone}</div>
              <div className="text-[13px] text-[var(--fg-subtle)]">Move-in: {formatDate(tenant.moveInDate, locale)}</div>
            </div>
          ) : (
            <p className="text-sm text-[var(--fg-subtle)]">No resident currently assigned to this unit.</p>
          )}
          {lease && (
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 text-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold">{lease.leaseNumber}</span>
                <StatusBadge status={lease.status} />
              </div>
              <div className="text-[13px] text-[var(--fg-muted)]">
                {formatDate(lease.startDate, locale)} → {formatDate(lease.endDate, locale)}
              </div>
              <div className="text-[13px] font-medium tabular-nums">
                Rent: {formatJPY(lease.monthlyRent)} · Deposit: {formatJPY(lease.securityDeposit)}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Unit Maintenance History ({unitOrders.length})</h2>
          {unitOrders.length === 0 ? (
            <p className="text-sm text-[var(--fg-subtle)]">No open or historical work orders for this unit.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {unitOrders.map((wo) => (
                <div key={wo.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{wo.title}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)]">{wo.code} · {wo.assignee}</div>
                  </div>
                  <StatusBadge status={wo.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
