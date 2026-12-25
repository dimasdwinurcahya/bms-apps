"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRightLeft, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Inspection,
  InspectionTemplate,
  MaintenanceRequest,
  MaintenanceSchedule,
  PartInventoryItem,
  WorkOrder,
} from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate, formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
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

function MaintenanceContent() {
  const searchParams = useSearchParams();
  const {
    locale,
    buildings,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    maintenanceRequests,
    addMaintenanceRequest,
    convertRequestToWorkOrder,
    workOrders,
    addWorkOrder,
    updateWorkOrderStatus,
    schedules,
    addSchedule,
    inspections,
    addInspection,
    inspectionTemplates,
    addInspectionTemplate,
    parts,
    addPart,
  } = useAppStore();

  const [tab, setTab] = useState("work-orders");
  const [modalType, setModalType] = useState<
    null | "request" | "work-order" | "schedule" | "inspection" | "template" | "part"
  >(null);
  const [photoPreview, setPhotoPreview] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (searchParams.get("action") === "new-wo") {
      setTab("work-orders");
      setModalType("work-order");
    }
  }, [searchParams]);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;

  const [reqForm, setReqForm] = useState({
    buildingId: defaultBuilding,
    unitNumber: "305",
    tenantName: "Haruka Sato",
    title: "",
    category: "Plumbing" as MaintenanceRequest["category"],
    priority: "Normal" as MaintenanceRequest["priority"],
  });
  const [woForm, setWoForm] = useState({
    buildingId: defaultBuilding,
    unitNumber: "402",
    title: "",
    assignee: "Kenji Sato",
    priority: "High" as WorkOrder["priority"],
    estimatedCost: 20000,
    scheduledDate: "2026-12-20",
  });
  const [schForm, setSchForm] = useState({
    buildingId: defaultBuilding,
    title: "",
    description: "",
    frequency: "Monthly" as MaintenanceSchedule["frequency"],
    interval: 1,
    dayOfMonth: 15,
    priority: "Normal" as MaintenanceSchedule["priority"],
    preferredTime: "09:00",
    estimatedMinutes: 60,
  });
  const [insForm, setInsForm] = useState({
    buildingId: defaultBuilding,
    unitNumber: "",
    type: "Routine" as Inspection["type"],
    date: "2026-12-22",
    inspector: "Mika Ito",
  });
  const [tplForm, setTplForm] = useState({
    name: "",
    description: "",
    appliesTo: "Unit" as InspectionTemplate["appliesTo"],
    active: true,
    items: [{ section: "General", label: "Visual condition check", type: "Condition Rating" as InspectionTemplate["items"][number]["type"] }],
  });
  const [partForm, setPartForm] = useState({
    buildingId: defaultBuilding,
    sku: "",
    name: "",
    category: "HVAC" as PartInventoryItem["category"],
    quantity: 10,
    minStock: 5,
    unitCost: 3500,
    location: "B1 Storage",
  });

  const bRequests = filterByBuilding(maintenanceRequests);
  const bWorkOrders = filterByBuilding(workOrders);
  const bSchedules = filterByBuilding(schedules);
  const bInspections = filterByBuilding(inspections);
  const bParts = filterByBuilding(parts);

  const primaryActionForTab = () => {
    const map: Record<string, { label: string; modal: typeof modalType }> = {
      "work-orders": { label: "Create Work Order", modal: "work-order" },
      requests: { label: "Log Request", modal: "request" },
      schedules: { label: "Create Schedule", modal: "schedule" },
      inspections: { label: "Create Inspection", modal: "inspection" },
      templates: { label: "Create Template", modal: "template" },
      parts: { label: "Add Part", modal: "part" },
    };
    const cfg = map[tab];
    return (
      <Button variant="primary" onClick={() => setModalType(cfg.modal)}>
        <Plus className="h-4 w-4" />
        {cfg.label}
      </Button>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Operations & Maintenance" }, { label: "Maintenance" }]}
        title="Maintenance & Preventive Ops"
        description="Track resident repair requests, work orders, preventive schedules, inspections, and spare parts"
        actions={primaryActionForTab()}
      />

      <KpiStrip
        items={[
          { label: "Open Work Orders", value: bWorkOrders.filter((w) => !["Completed", "Cancelled"].includes(w.status)).length, tone: "warning" },
          { label: "Incoming Requests", value: bRequests.filter((r) => r.status !== "Resolved").length, tone: "info" },
          { label: "Active Schedules", value: bSchedules.length },
          { label: "Inspections", value: bInspections.length },
          { label: "Low-Stock Parts", value: bParts.filter((p) => p.quantity <= p.minStock).length, tone: bParts.some((p) => p.quantity <= p.minStock) ? "danger" : "success" },
        ]}
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "work-orders", label: "Work Orders", count: bWorkOrders.length },
          { id: "requests", label: "Requests", count: bRequests.length },
          { id: "schedules", label: "Schedules", count: bSchedules.length },
          { id: "inspections", label: "Inspections", count: bInspections.length },
          { id: "templates", label: "Inspection Templates", count: inspectionTemplates.length },
          { id: "parts", label: "Parts Inventory", count: bParts.length },
        ]}
      />

      {tab === "work-orders" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Assignee</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Est. Cost</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bWorkOrders.map((wo) => (
                <tr key={wo.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5 font-mono text-[13px]">{wo.code}</td>
                  <td className="px-5 py-3.5 font-medium">{wo.title}</td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{getBuildingName(wo.buildingId)} · {wo.unitNumber}</td>
                  <td className="px-5 py-3.5">{wo.assignee}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={wo.priority} /></td>
                  <td className="px-5 py-3.5 tabular-nums font-medium">{formatJPY(wo.estimatedCost)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={wo.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <Select
                      value={wo.status}
                      onChange={(e) => {
                        updateWorkOrderStatus(wo.id, e.target.value as WorkOrder["status"]);
                        toast.success(`Updated ${wo.code}`);
                      }}
                      className="w-40 ml-auto"
                    >
                      {["Pending", "Approved", "Scheduled", "Assigned", "In Progress", "Completed", "Cancelled"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "requests" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Issue</th>
                <th className="px-5 py-3.5">Reporter & Unit</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bRequests.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5 font-mono text-[13px]">{r.code}</td>
                  <td className="px-5 py-3.5 font-medium">
                    <div className="flex items-center gap-2.5">
                      {r.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setPhotoPreview({ url: r.photoUrl!, title: `${r.code} · ${r.title}` })}
                          className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] cursor-zoom-in"
                          aria-label={`View photo for ${r.code}`}
                        >
                          <img src={r.photoUrl} alt={r.title} className="h-full w-full object-cover" />
                        </button>
                      )}
                      <span>{r.title}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{r.tenantName} · Unit {r.unitNumber}</td>
                  <td className="px-5 py-3.5"><Badge>{r.category}</Badge></td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.priority} /></td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    {r.status !== "Converted to WO" && r.status !== "Resolved" && (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => {
                          convertRequestToWorkOrder(r.id);
                          toast.success(`Converted ${r.code} into a Work Order`);
                        }}
                      >
                        <ArrowRightLeft className="h-4 w-4" /> Convert to WO
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "schedules" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bSchedules.map((s) => (
            <Card key={s.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{s.title}</div>
                  <div className="text-[13px] text-[var(--fg-muted)]">{getBuildingName(s.buildingId)} · Every {s.interval} ({s.frequency})</div>
                </div>
                <StatusBadge status={s.priority} />
              </div>
              <p className="text-sm text-[var(--fg-muted)]">{s.description}</p>
              <div className="text-[13px] text-[var(--fg-subtle)] tabular-nums">
                Next run: {formatDate(s.nextRun, locale)} at {s.preferredTime} · Est. {s.estimatedMinutes} min
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "inspections" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Building / Unit</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Template</th>
                <th className="px-5 py-3.5">Inspector</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bInspections.map((ins) => (
                <tr key={ins.id}>
                  <td className="px-5 py-3.5 font-medium">{getBuildingName(ins.buildingId)}{ins.unitNumber ? ` · Unit ${ins.unitNumber}` : ""}</td>
                  <td className="px-5 py-3.5"><Badge>{ins.type}</Badge></td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{ins.templateName ?? "Standard"}</td>
                  <td className="px-5 py-3.5">{ins.inspector}</td>
                  <td className="px-5 py-3.5 tabular-nums">{formatDate(ins.date, locale)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={ins.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "templates" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {inspectionTemplates.map((it) => (
            <Card key={it.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-semibold">{it.name}</div>
                  <div className="text-[13px] text-[var(--fg-muted)]">{it.description}</div>
                </div>
                <Badge tone="accent">Applies to: {it.appliesTo}</Badge>
              </div>
              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                {it.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between px-2.5 py-1.5 text-[13px]">
                    <span><strong className="text-[var(--fg-muted)]">{item.section}:</strong> {item.label}</span>
                    <Badge>{item.type}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "parts" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">SKU</th>
                <th className="px-5 py-3.5">Part Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Stock</th>
                <th className="px-5 py-3.5">Unit Cost</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bParts.map((p) => {
                const low = p.quantity <= p.minStock;
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5 font-mono text-[13px]">{p.sku}</td>
                    <td className="px-5 py-3.5 font-medium">{p.name}</td>
                    <td className="px-5 py-3.5"><Badge>{p.category}</Badge></td>
                    <td className="px-5 py-3.5 text-[var(--fg-muted)]">{p.location}</td>
                    <td className="px-5 py-3.5 tabular-nums font-semibold">{p.quantity} <span className="font-normal text-[var(--fg-subtle)]">(min {p.minStock})</span></td>
                    <td className="px-5 py-3.5 tabular-nums">{formatJPY(p.unitCost)}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={low ? "danger" : "success"} dot>{low ? "Low Stock" : "In Stock"}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modals for ALL 6 Tabs */}
      <Modal
        open={modalType === "work-order"}
        onClose={() => setModalType(null)}
        title="Create Work Order"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!woForm.title.trim()) return toast.error("Work order title is required");
                addWorkOrder({ ...woForm, status: "Scheduled" });
                toast.success("Work order created");
                setModalType(null);
                setWoForm((f) => ({ ...f, title: "" }));
              }}
            >
              Create Work Order
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Title" required className="sm:col-span-2">
            <Input value={woForm.title} onChange={(e) => setWoForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Replace hallway lighting ballast" />
          </FieldLabel>
          <FieldLabel label="Building" required>
            <Select value={woForm.buildingId} onChange={(e) => setWoForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Unit / Area" required>
            <Input value={woForm.unitNumber} onChange={(e) => setWoForm((f) => ({ ...f, unitNumber: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Assignee" required>
            <Input value={woForm.assignee} onChange={(e) => setWoForm((f) => ({ ...f, assignee: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Priority" required>
            <Select value={woForm.priority} onChange={(e) => setWoForm((f) => ({ ...f, priority: e.target.value as WorkOrder["priority"] }))}>
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Estimated Cost (¥)">
            <Input type="number" min={0} value={woForm.estimatedCost} onChange={(e) => setWoForm((f) => ({ ...f, estimatedCost: Number(e.target.value) }))} />
          </FieldLabel>
          <FieldLabel label="Scheduled Date" required>
            <Input type="date" value={woForm.scheduledDate} onChange={(e) => setWoForm((f) => ({ ...f, scheduledDate: e.target.value }))} />
          </FieldLabel>
        </div>
      </Modal>

      <Modal
        open={modalType === "request"}
        onClose={() => setModalType(null)}
        title="Log Maintenance Request"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!reqForm.title.trim()) return toast.error("Issue title is required");
                addMaintenanceRequest({ ...reqForm, status: "New" });
                toast.success("Maintenance request logged");
                setModalType(null);
                setReqForm((f) => ({ ...f, title: "" }));
              }}
            >
              Log Request
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Issue Title" required className="sm:col-span-2">
            <Input value={reqForm.title} onChange={(e) => setReqForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Bathroom exhaust fan rattling" />
          </FieldLabel>
          <FieldLabel label="Building" required>
            <Select value={reqForm.buildingId} onChange={(e) => setReqForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Unit" required>
            <Input value={reqForm.unitNumber} onChange={(e) => setReqForm((f) => ({ ...f, unitNumber: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Category" required>
            <Select value={reqForm.category} onChange={(e) => setReqForm((f) => ({ ...f, category: e.target.value as MaintenanceRequest["category"] }))}>
              {["HVAC", "Plumbing", "Electrical", "Structural", "Appliance", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Priority" required>
            <Select value={reqForm.priority} onChange={(e) => setReqForm((f) => ({ ...f, priority: e.target.value as MaintenanceRequest["priority"] }))}>
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </FieldLabel>
        </div>
      </Modal>

      <Modal
        open={modalType === "schedule"}
        onClose={() => setModalType(null)}
        title="Create Preventive Maintenance Schedule"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!schForm.title.trim()) return toast.error("Schedule title is required");
                addSchedule({ ...schForm, nextRun: "2027-01-15" });
                toast.success("Preventive schedule created");
                setModalType(null);
              }}
            >
              Create Schedule
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Title" required className="sm:col-span-2">
            <Input value={schForm.title} onChange={(e) => setSchForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., HVAC Filter Replacement" />
          </FieldLabel>
          <FieldLabel label="Building" required>
            <Select value={schForm.buildingId} onChange={(e) => setSchForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Frequency" required>
            <Select value={schForm.frequency} onChange={(e) => setSchForm((f) => ({ ...f, frequency: e.target.value as MaintenanceSchedule["frequency"] }))}>
              {["Daily", "Weekly", "Monthly", "Quarterly", "Semi-Annual", "Annual"].map((fr) => <option key={fr} value={fr}>{fr}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Day of Month (1–31)">
            <Input type="number" min={1} max={31} value={schForm.dayOfMonth} onChange={(e) => setSchForm((f) => ({ ...f, dayOfMonth: Number(e.target.value) }))} />
          </FieldLabel>
          <FieldLabel label="Preferred Time">
            <Input type="time" value={schForm.preferredTime} onChange={(e) => setSchForm((f) => ({ ...f, preferredTime: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Estimated Minutes">
            <Input type="number" min={15} value={schForm.estimatedMinutes} onChange={(e) => setSchForm((f) => ({ ...f, estimatedMinutes: Number(e.target.value) }))} />
          </FieldLabel>
          <FieldLabel label="Priority">
            <Select value={schForm.priority} onChange={(e) => setSchForm((f) => ({ ...f, priority: e.target.value as MaintenanceSchedule["priority"] }))}>
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Description" className="sm:col-span-2">
            <Textarea rows={2} value={schForm.description} onChange={(e) => setSchForm((f) => ({ ...f, description: e.target.value }))} />
          </FieldLabel>
        </div>
      </Modal>

      <Modal
        open={modalType === "inspection"}
        onClose={() => setModalType(null)}
        title="Schedule Inspection"
        subtitle="Building dropdown is pre-populated immediately on open"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                addInspection({ ...insForm, unitNumber: insForm.unitNumber || undefined, status: "Scheduled", templateName: inspectionTemplates[0]?.name });
                toast.success("Inspection scheduled");
                setModalType(null);
              }}
            >
              Create Inspection
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Building" required>
            <Select value={insForm.buildingId} onChange={(e) => setInsForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Inspection Type" required>
            <Select value={insForm.type} onChange={(e) => setInsForm((f) => ({ ...f, type: e.target.value as Inspection["type"] }))}>
              {["Move In", "Move Out", "Routine", "Maintenance", "Preventive", "Compliance", "Emergency"].map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Inspection Date" required>
            <Input type="date" value={insForm.date} onChange={(e) => setInsForm((f) => ({ ...f, date: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Unit (Optional)">
            <Input value={insForm.unitNumber} onChange={(e) => setInsForm((f) => ({ ...f, unitNumber: e.target.value }))} placeholder="e.g., 1003" />
          </FieldLabel>
        </div>
      </Modal>

      <Modal
        open={modalType === "template"}
        onClose={() => setModalType(null)}
        title="Create Inspection Template"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!tplForm.name.trim()) return toast.error("Template name is required");
                addInspectionTemplate(tplForm);
                toast.success("Inspection template saved");
                setModalType(null);
              }}
            >
              Create Template
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldLabel label="Template Name" required>
              <Input value={tplForm.name} onChange={(e) => setTplForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Unit Move-Out Checklist" />
            </FieldLabel>
            <FieldLabel label="Applies To" required>
              <Select value={tplForm.appliesTo} onChange={(e) => setTplForm((f) => ({ ...f, appliesTo: e.target.value as InspectionTemplate["appliesTo"] }))}>
                <option value="Unit">Unit</option>
                <option value="Facility">Facility</option>
                <option value="Both">Both</option>
              </Select>
            </FieldLabel>
          </div>
          <Checkbox checked={tplForm.active} onChange={(v) => setTplForm((f) => ({ ...f, active: v }))} label="Template active" />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Checklist Items</span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setTplForm((f) => ({
                    ...f,
                    items: [...f.items, { section: "General", label: "", type: "Pass/Fail" }],
                  }))
                }
              >
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </div>
            {tplForm.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-7 items-center">
                <Input className="sm:col-span-2" placeholder="Section" value={item.section} onChange={(e) => { const next = [...tplForm.items]; next[idx] = { ...item, section: e.target.value }; setTplForm((f) => ({ ...f, items: next })); }} />
                <Input className="sm:col-span-2" placeholder="Checklist item label" value={item.label} onChange={(e) => { const next = [...tplForm.items]; next[idx] = { ...item, label: e.target.value }; setTplForm((f) => ({ ...f, items: next })); }} />
                <Select className="sm:col-span-2" value={item.type} onChange={(e) => { const next = [...tplForm.items]; next[idx] = { ...item, type: e.target.value as InspectionTemplate["items"][number]["type"] }; setTplForm((f) => ({ ...f, items: next })); }}>
                  {["Condition Rating", "Pass/Fail", "Text", "Photo Required", "Numeric"].map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
                <Button type="button" size="xs" variant="ghost" onClick={() => setTplForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        open={modalType === "part"}
        onClose={() => setModalType(null)}
        title="Add Part to Inventory"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalType(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!partForm.sku.trim() || !partForm.name.trim()) return toast.error("SKU and Part Name are required");
                addPart(partForm);
                toast.success(`Added ${partForm.name} to inventory`);
                setModalType(null);
              }}
            >
              Add Part
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Building" required>
            <Select value={partForm.buildingId} onChange={(e) => setPartForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="SKU" required>
            <Input value={partForm.sku} onChange={(e) => setPartForm((f) => ({ ...f, sku: e.target.value }))} placeholder="e.g., HVAC-FLT-20" />
          </FieldLabel>
          <FieldLabel label="Part Name" required className="sm:col-span-2">
            <Input value={partForm.name} onChange={(e) => setPartForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., HEPA Corridor Filter" />
          </FieldLabel>
          <FieldLabel label="Category" required>
            <Select value={partForm.category} onChange={(e) => setPartForm((f) => ({ ...f, category: e.target.value as PartInventoryItem["category"] }))}>
              {["HVAC", "Plumbing", "Electrical", "Hardware", "Consumables"].map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Storage Location">
            <Input value={partForm.location} onChange={(e) => setPartForm((f) => ({ ...f, location: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Quantity" required>
            <Input type="number" min={0} value={partForm.quantity} onChange={(e) => setPartForm((f) => ({ ...f, quantity: Number(e.target.value) }))} />
          </FieldLabel>
          <FieldLabel label="Min Stock Alert">
            <Input type="number" min={0} value={partForm.minStock} onChange={(e) => setPartForm((f) => ({ ...f, minStock: Number(e.target.value) }))} />
          </FieldLabel>
          <FieldLabel label="Unit Cost (¥)">
            <Input type="number" min={0} value={partForm.unitCost} onChange={(e) => setPartForm((f) => ({ ...f, unitCost: Number(e.target.value) }))} />
          </FieldLabel>
        </div>
      </Modal>

      {/* Resident Attached Damage Photo Preview */}
      <Modal
        open={Boolean(photoPreview)}
        onClose={() => setPhotoPreview(null)}
        title={photoPreview?.title ?? "Attached Photo"}
        maxWidth="max-w-lg"
        compactMobile
        footer={
          <Button variant="primary" onClick={() => setPhotoPreview(null)}>
            Close
          </Button>
        }
      >
        {photoPreview && (
          <div className="flex flex-col items-center gap-3">
            <img
              src={photoPreview.url}
              alt={photoPreview.title}
              className="max-h-[65vh] w-auto max-w-full rounded-2xl border border-[var(--border)] object-contain"
            />
            <a
              href={photoPreview.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Open full image in new tab
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--fg-subtle)]">Loading maintenance...</div>}>
      <MaintenanceContent />
    </Suspense>
  );
}
