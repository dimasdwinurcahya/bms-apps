"use client";

import React, { useEffect, useMemo, useState } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  Calendar,
  GanttChartSquare,
  KanbanSquare,
  LayoutGrid,
  List,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { TaskItem } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate, getTodayIso } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  Modal,
  PageHeader,
  Select,
  SlideOver,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";

const STATUSES: TaskItem["status"][] = ["To Do", "In Progress", "On Hold", "Completed", "Cancelled"];

export default function TasksPage() {
  const {
    locale,
    buildings,
    tasks,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addTask,
    updateTaskStatus,
  } = useAppStore();

  const isMobile = useMediaQuery("(max-width:767px)");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [viewMode, setViewMode] = useState("list");
  useEffect(() => {
    if (isMobile && viewMode === "list") setViewMode("card");
  }, [isMobile]);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState({
    buildingId: defaultBuilding,
    unitNumber: "",
    title: "",
    description: "",
    type: "Maintenance" as TaskItem["type"],
    status: "To Do" as TaskItem["status"],
    priority: "Normal" as TaskItem["priority"],
    severity: "Medium" as TaskItem["severity"],
    assignedTo: "Kenji Sato",
    dueDate: "2026-12-22",
  });

  const scoped = filterByBuilding(tasks);
  const filtered = useMemo(
    () =>
      scoped.filter((t) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || t.status === statusFilter;
        const matchesType = typeFilter === "All" || t.type === typeFilter;
        return matchesQ && matchesStatus && matchesType;
      }),
    [scoped, search, statusFilter, typeFilter]
  );

  const todayIso = getTodayIso();
  const overdueCount = scoped.filter((t) => !["Completed", "Cancelled"].includes(t.status) && t.dueDate < todayIso).length;
  const calendarDates = useMemo(() => {
    const set = new Set<string>([todayIso]);
    filtered.forEach((t) => {
      if (t.dueDate) set.add(t.dueDate);
    });
    return Array.from(set).sort();
  }, [filtered, todayIso]);

  const handleCreate = () => {
    if (!form.title.trim()) {
      toast.error("Task title is required");
      return;
    }
    addTask({
      buildingId: form.buildingId,
      unitNumber: form.unitNumber || undefined,
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      status: form.status,
      priority: form.priority,
      severity: form.severity,
      assignedTo: form.assignedTo,
      dueDate: form.dueDate,
    });
    toast.success(`Created task "${form.title}"`);
    setCreateOpen(false);
    setForm((f) => ({ ...f, title: "", description: "", unitNumber: "" }));
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Operations & Maintenance" }, { label: "Tasks & Board" }]}
        title="Tasks & Work Board"
        description="Unified operational task management across List, Card, Kanban, Calendar, and Timeline views"
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Task
          </Button>
        }
      />

      {/* Full-width legible KPIs (no "In Progr..." truncation, accurate sum) */}
      <KpiStrip
        items={[
          { label: "Total Tasks", value: scoped.length, active: statusFilter === "All", onClick: () => setStatusFilter("All") },
          { label: "To Do", value: scoped.filter((t) => t.status === "To Do").length, tone: "info", active: statusFilter === "To Do", onClick: () => setStatusFilter("To Do") },
          { label: "In Progress", value: scoped.filter((t) => t.status === "In Progress").length, tone: "warning", active: statusFilter === "In Progress", onClick: () => setStatusFilter("In Progress") },
          { label: "Completed", value: scoped.filter((t) => t.status === "Completed").length, tone: "success", active: statusFilter === "Completed", onClick: () => setStatusFilter("Completed") },
          { label: "Overdue", value: overdueCount, sub: `${scoped.filter((t) => t.status === "On Hold").length} on hold`, tone: overdueCount > 0 ? "danger" : "neutral" },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search task code, title, or assignee..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        hasActiveFilters={statusFilter !== "All" || typeFilter !== "All"}
        onResetFilters={() => {
          setStatusFilter("All");
          setTypeFilter("All");
        }}
        extraViews={[
          { id: "list", label: "List", icon: <List className="h-4 w-4" /> },
          { id: "card", label: "Card", icon: <LayoutGrid className="h-4 w-4" /> },
          { id: "kanban", label: "Kanban", icon: <KanbanSquare className="h-4 w-4" /> },
          { id: "calendar", label: "Calendar", icon: <Calendar className="h-4 w-4" /> },
          { id: "timeline", label: "Timeline", icon: <GanttChartSquare className="h-4 w-4" /> },
        ]}
      >
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Types</option>
            {["Maintenance", "Inspection", "Cleaning", "Administrative", "Safety", "IT", "Event", "Other"].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Adjust your filters or create a new task."
          action={<Button variant="primary" onClick={() => setCreateOpen(true)}>Create Task</Button>}
        />
      ) : viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Severity</th>
                <th className="px-5 py-3.5">Assigned To</th>
                <th className="px-5 py-3.5">Due Date</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5 font-mono text-[13px] text-[var(--fg-muted)]">{t.code}</td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveTask(t)}
                      className="text-left font-medium text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {t.title}
                    </button>
                    <div className="text-[13px] text-[var(--fg-subtle)]">
                      {getBuildingName(t.buildingId)}{t.unitNumber ? ` · Unit ${t.unitNumber}` : ""}
                    </div>
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                  <td className="px-5 py-3.5"><Badge>{t.type}</Badge></td>
                  <td className="px-5 py-3.5"><StatusBadge status={t.priority} /></td>
                  {/* Restored Severity column omitted in legacy List View */}
                  <td className="px-5 py-3.5"><StatusBadge status={t.severity} /></td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{t.assignedTo}</td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{formatDate(t.dueDate, locale)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Button size="xs" variant="secondary" onClick={() => setActiveTask(t)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Card key={t.id} className="p-5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] text-[var(--fg-subtle)]">{t.code}</span>
                  <StatusBadge status={t.status} />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTask(t)}
                  className="mt-1 block text-left text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                >
                  {t.title}
                </button>
                <p className="mt-1 line-clamp-2 text-[13px] text-[var(--fg-muted)]">{t.description}</p>
                {/* Clearly labeled Priority vs Severity badges (fixes ambiguous unlabeled dual chips) */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Badge tone="warning">Priority: {t.priority}</Badge>
                  <Badge tone="danger">Severity: {t.severity}</Badge>
                  <Badge>{t.type}</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 text-[13px] text-[var(--fg-muted)]">
                <span>{t.assignedTo}</span>
                <span className="tabular-nums">Due {formatDate(t.dueDate, locale)}</span>
              </div>
            </Card>
          ))}
        </div>
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {(["To Do", "In Progress", "On Hold", "Completed"] as const).map((col) => {
            const colItems = filtered.filter((t) => t.status === col);
            return (
              <div key={col} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-2.5 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-sm font-semibold text-[var(--fg)]">{col}</span>
                  <Badge>{colItems.length}</Badge>
                </div>
                <div className="space-y-2">
                  {colItems.map((t) => (
                    <Card key={t.id} className="p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm text-[var(--fg-subtle)]">{t.code}</span>
                        <Badge tone="warning">P: {t.priority}</Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTask(t)}
                        className="block text-left text-sm font-medium hover:text-[var(--accent)] cursor-pointer"
                      >
                        {t.title}
                      </button>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm text-[var(--fg-subtle)]">{t.assignedTo}</span>
                        <Select
                          value={t.status}
                          onChange={(e) => {
                            updateTaskStatus(t.id, e.target.value as TaskItem["status"]);
                            toast.success(`Moved ${t.code} to ${e.target.value}`);
                          }}
                          className="w-40 shrink-0"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === "calendar" ? (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Scheduled Tasks ({filtered.length})</h2>
            <Badge tone="accent">{calendarDates.length} Active Dates</Badge>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {calendarDates.map((date) => {
              const dayTasks = filtered.filter((t) => t.dueDate === date);
              return (
                <div key={date} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/30 p-3 min-h-[110px]">
                  <div className="mb-2 flex items-center justify-between text-[13px] font-semibold tabular-nums">
                    <span>{formatDate(date, locale)}</span>
                    {date === todayIso && <Badge tone="accent">Today</Badge>}
                  </div>
                  <div className="space-y-1.5">
                    {dayTasks.length === 0 ? (
                      <div className="text-xs text-[var(--fg-subtle)]">No tasks due</div>
                    ) : (
                      dayTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTask(t)}
                          className="w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1.5 text-left text-[13px] hover:border-[var(--accent)] cursor-pointer truncate"
                        >
                          <span className="font-mono text-xs text-[var(--fg-subtle)] mr-1">{t.code}</span>
                          {t.title}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="p-5 space-y-2.5">
          <h2 className="text-base font-semibold">Task Timeline ({filtered.length})</h2>
          {filtered
            .slice()
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .map((t) => (
              <div key={t.id} className="flex items-center gap-3 text-sm">
                <div className="w-24 shrink-0 font-mono text-[13px] text-[var(--fg-subtle)]">{formatDate(t.dueDate, locale)}</div>
                <div className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/50 px-3 py-3 flex items-center justify-between gap-2">
                  <button type="button" onClick={() => setActiveTask(t)} className="font-medium hover:text-[var(--accent)] cursor-pointer text-left">
                    {t.code} · {t.title}
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[13px] text-[var(--fg-muted)]">{t.assignedTo}</span>
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              </div>
            ))}
        </Card>
      )}

      {/* Working Task Detail SlideOver (fixes TSK-1 View Details bug) */}
      <SlideOver
        open={Boolean(activeTask)}
        onClose={() => setActiveTask(null)}
        title={activeTask ? `${activeTask.code} — ${activeTask.title}` : ""}
        subtitle={activeTask ? `${getBuildingName(activeTask.buildingId)}${activeTask.unitNumber ? ` · Unit ${activeTask.unitNumber}` : ""}` : ""}
      >
        {activeTask && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={activeTask.status} />
              <Badge tone="warning">Priority: {activeTask.priority}</Badge>
              <Badge tone="danger">Severity: {activeTask.severity}</Badge>
              <Badge>{activeTask.type}</Badge>
            </div>
            <p className="text-[var(--fg-muted)] leading-relaxed">{activeTask.description || "No description provided."}</p>
            <dl className="grid grid-cols-2 gap-y-2 rounded-2xl border border-[var(--border)] p-3">
              <dt className="text-[var(--fg-subtle)]">Assigned To</dt>
              <dd className="font-medium">{activeTask.assignedTo}</dd>
              <dt className="text-[var(--fg-subtle)]">Due Date</dt>
              <dd className="tabular-nums">{formatDate(activeTask.dueDate, locale)}</dd>
            </dl>
            <FieldLabel label="Update Status">
              <Select
                value={activeTask.status}
                onChange={(e) => {
                  const nextStatus = e.target.value as TaskItem["status"];
                  updateTaskStatus(activeTask.id, nextStatus);
                  setActiveTask({ ...activeTask, status: nextStatus });
                  toast.success(`Updated ${activeTask.code} to ${nextStatus}`);
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </FieldLabel>
          </div>
        )}
      </SlideOver>

      {/* Create Task Modal (restores missing + Create Task workflow) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Task"
        subtitle="Assign operational work across buildings and units"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate}>Create Task</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldLabel label="Title" required className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Inspect rooftop exhaust fan" />
          </FieldLabel>
          <FieldLabel label="Building" required>
            <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="Unit (Optional)">
            <Input value={form.unitNumber} onChange={(e) => setForm((f) => ({ ...f, unitNumber: e.target.value }))} placeholder="e.g., 402" />
          </FieldLabel>
          <FieldLabel label="Type" required>
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as TaskItem["type"] }))}>
              {["Maintenance", "Inspection", "Cleaning", "Administrative", "Safety", "IT", "Event", "Other"].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="Assigned To">
            <Input value={form.assignedTo} onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Priority" required>
            <Select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskItem["priority"] }))}>
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Severity" required>
            <Select value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as TaskItem["severity"] }))}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </Select>
          </FieldLabel>
          <FieldLabel label="Due Date" required>
            <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Description" className="sm:col-span-2">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Step-by-step details..." />
          </FieldLabel>
        </div>
      </Modal>
    </div>
  );
}
