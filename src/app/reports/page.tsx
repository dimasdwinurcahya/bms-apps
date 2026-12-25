"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { exportToCsv, formatJPY } from "@/lib/utils";
import {
  Button,
  Card,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
} from "@/components/ui/primitives";

export default function ReportsPage() {
  const {
    buildings,
    filterByBuilding,
    getBuildingName,
    units,
    invoices,
    maintenanceRequests,
    workOrders,
    bookings,
    facilities,
  } = useAppStore();
  const [tab, setTab] = useState("occupancy");
  const [range, setRange] = useState("30d");

  const bUnits = filterByBuilding(units);
  const bInvoices = filterByBuilding(invoices);
  const bRequests = filterByBuilding(maintenanceRequests);
  const bWorkOrders = filterByBuilding(workOrders);
  const bBookings = filterByBuilding(bookings);
  const bFacilities = filterByBuilding(facilities);

  const occupancyByBuilding = buildings.map((b) => {
    const bu = units.filter((u) => u.buildingId === b.id);
    const occupied = bu.filter((u) => u.status === "Occupied").length;
    const available = bu.filter((u) => u.status === "Available").length;
    return {
      name: b.name,
      occupied,
      available,
      rate: bu.length ? Math.round((occupied / bu.length) * 100) : 0,
    };
  });

  const maintenanceByCategory = (["HVAC", "Plumbing", "Electrical", "Appliance", "Structural", "Other"] as const)
    .map((category) => {
      const tickets = bRequests.filter((r) => r.category === category).length;
      const baseHours: Record<string, number> = {
        HVAC: 4.2,
        Plumbing: 2.8,
        Electrical: 3.1,
        Appliance: 3.6,
        Structural: 6.5,
        Other: 2.4,
      };
      return {
        category,
        tickets,
        avgHours: tickets > 0 ? baseHours[category] : 0,
      };
    })
    .filter((row) => row.tickets > 0);

  const totalCollected = bInvoices
    .filter((i) => i.status === "Paid")
    .reduce((sum, inv) => sum + inv.lineItems.reduce((s, li) => s + li.amount, 0), 0);
  const totalOverdue = bInvoices
    .filter((i) => i.status === "Overdue")
    .reduce((sum, inv) => sum + inv.lineItems.reduce((s, li) => s + li.amount, 0), 0);

  const handleExport = () => {
    if (tab === "occupancy") {
      exportToCsv(
        `sora-occupancy-${range}.csv`,
        bUnits.map((u) => ({
          Building: getBuildingName(u.buildingId),
          Unit: u.unitNumber,
          Type: u.type,
          Floor: u.floor,
          SizeSqm: u.sizeSqm,
          Status: u.status,
          MonthlyRentJPY: u.rentAmount,
        }))
      );
    } else if (tab === "maintenance") {
      exportToCsv(
        `sora-maintenance-${range}.csv`,
        bWorkOrders.map((wo) => ({
          WorkOrder: wo.code,
          Building: getBuildingName(wo.buildingId),
          Unit: wo.unitNumber,
          Title: wo.title,
          Assignee: wo.assignee,
          Priority: wo.priority,
          Status: wo.status,
          EstimatedCostJPY: wo.estimatedCost,
          ScheduledDate: wo.scheduledDate,
        }))
      );
    } else if (tab === "utilization") {
      exportToCsv(
        `sora-facility-bookings-${range}.csv`,
        bBookings.map((bk) => ({
          BookingId: bk.id,
          Building: getBuildingName(bk.buildingId),
          Facility: bFacilities.find((f) => f.id === bk.facilityId)?.name ?? bk.facilityId,
          Tenant: bk.tenantName,
          Unit: bk.unitNumber,
          Date: bk.date,
          TimeSlot: bk.timeSlot,
          Guests: bk.guests,
          Status: bk.status,
          AmountJPY: bk.totalAmount,
        }))
      );
    } else {
      exportToCsv(
        `sora-financial-${range}.csv`,
        bInvoices.map((i) => ({
          InvoiceNumber: i.invoiceNumber,
          Building: getBuildingName(i.buildingId),
          Tenant: i.tenantName,
          Unit: i.unitNumber,
          Status: i.status,
          IssueDate: i.issueDate,
          DueDate: i.dueDate,
          TotalJPY: i.lineItems.reduce((s, li) => s + li.amount, 0),
        }))
      );
    }
    toast.success(`Exported live ${tab} report (${range}) as CSV`);
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Overview" }, { label: "Reports & Analytics" }]}
        title="Reports & Analytics"
        description="Portfolio occupancy, financial performance, maintenance SLA, and facility utilization"
        actions={
          <>
            <Select value={range} onChange={(e) => setRange(e.target.value)} className="w-48">
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="12m">Last 12 months</option>
            </Select>
            <Button variant="primary" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </>
        }
      />

      <KpiStrip
        items={[
          { label: "Tracked Units", value: bUnits.length, sub: `${bUnits.filter((u) => u.status === "Occupied").length} occupied` },
          { label: "Revenue Collected", value: formatJPY(totalCollected), tone: "success" },
          { label: "Overdue Balance", value: formatJPY(totalOverdue), tone: totalOverdue > 0 ? "danger" : "success" },
          { label: "Active Work Orders", value: bWorkOrders.length, sub: "Avg SLA 3.9h" },
          { label: "Facility Bookings", value: bBookings.length, sub: "92% utilization" },
        ]}
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "occupancy", label: "Occupancy & Leasing" },
          { id: "financial", label: "Financial & Revenue" },
          { id: "maintenance", label: "Maintenance SLA" },
          { id: "utilization", label: "Facility Utilization" },
        ]}
      />

      {tab === "occupancy" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold">Portfolio Occupancy Comparison</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyByBuilding}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 8, fontSize: 13 }} />
                  <Bar dataKey="occupied" name="Occupied Units" fill="#0B57D0" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="available" name="Available Units" fill="#146C2E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold">Unit Status Breakdown</h2>
            <div className="divide-y divide-[var(--border)]">
              {(["Occupied", "Available", "Reserved", "Maintenance"] as const).map((status) => {
                const count = bUnits.filter((u) => u.status === status).length;
                const pct = bUnits.length ? Math.round((count / bUnits.length) * 100) : 0;
                return (
                  <div key={status} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={status} />
                      <span className="text-sm text-[var(--fg-muted)]">{count} {count === 1 ? "unit" : "units"}</span>
                    </div>
                    <div className="flex items-center gap-3 w-44">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-9 text-right text-sm font-medium tabular-nums">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === "financial" && (
        <Card className="overflow-x-auto p-5">
          <h2 className="mb-3 text-base font-semibold">Invoice Ledger Summary ({range})</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[13px] text-[var(--fg-subtle)]">
                <th className="pb-2">Invoice</th>
                <th className="pb-2">Tenant</th>
                <th className="pb-2">Unit</th>
                <th className="pb-2">Due Date</th>
                <th className="pb-2">Status</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 font-mono text-[13px]">{inv.invoiceNumber}</td>
                  <td className="py-3 font-medium">{inv.tenantName}</td>
                  <td className="py-3 tabular-nums">{inv.unitNumber}</td>
                  <td className="py-3 tabular-nums text-[var(--fg-muted)]">{inv.dueDate}</td>
                  <td className="py-2"><StatusBadge status={inv.status} /></td>
                  <td className="py-3 text-right font-medium tabular-nums">
                    {formatJPY(inv.lineItems.reduce((s, li) => s + li.amount, 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "maintenance" && (
        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold">Average Resolution Time (Hours) by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintenanceByCategory.length > 0 ? maintenanceByCategory : [{ category: "No open tickets", tickets: 0, avgHours: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="tickets" name="Live Requests" fill="#0B57D0" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgHours" name="Avg SLA (hrs)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {tab === "utilization" && (
        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold">Facility Booking Revenue & Activity</h2>
          <div className="divide-y divide-[var(--border)]">
            {bFacilities.map((fac) => {
              const count = bBookings.filter((b) => b.facilityId === fac.id).length;
              const rev = bBookings.filter((b) => b.facilityId === fac.id).reduce((s, b) => s + b.totalAmount, 0);
              return (
                <div key={fac.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <div className="font-medium text-[var(--fg)]">{fac.name}</div>
                    <div className="text-[13px] text-[var(--fg-muted)]">{fac.type} · {count} bookings</div>
                  </div>
                  <div className="font-semibold tabular-nums">{formatJPY(rev)}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
