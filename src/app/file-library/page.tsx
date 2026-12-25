"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, FileText, FolderOpen, Image as ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { LibraryFile } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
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
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

export default function FileLibraryPage() {
  const {
    locale,
    currentUser,
    buildings,
    files,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addFile,
    deleteFiles,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState({
    buildingId: defaultBuilding,
    fileName: "",
    fileUrl: "",
    sizeKb: 0,
    title: "",
    category: "Contract" as LibraryFile["category"],
    status: "Active" as LibraryFile["status"],
    expiryDate: "",
    visibleToTenants: false,
    confidential: false,
    tagsText: "",
  });

  const handleRealFileSelect = async (file: File) => {
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "library");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Cloud upload failed");
        return;
      }
      const inferredCategory: LibraryFile["category"] = file.type.startsWith("image/")
        ? "Picture"
        : file.name.toLowerCase().includes("invoice")
          ? "Invoice"
          : file.name.toLowerCase().includes("lease") || file.name.toLowerCase().includes("contract")
            ? "Contract"
            : "Report";
      const cleanTitle = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      setForm((prev) => ({
        ...prev,
        fileName: data.fileName,
        fileUrl: data.url,
        sizeKb: data.sizeKb,
        title: prev.title || cleanTitle,
        category: inferredCategory,
      }));
      toast.success(`Uploaded "${data.fileName}" (${data.sizeKb} KB) to cloud storage`);
    } catch {
      toast.error("Network error while uploading file");
    } finally {
      setUploadingFile(false);
    }
  };

  const scoped = filterByBuilding(files);
  const filtered = useMemo(
    () =>
      scoped.filter((f) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          f.title.toLowerCase().includes(q) ||
          f.fileName.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q));
        const matchesCat = catFilter === "All" || f.category === catFilter;
        return matchesQ && matchesCat;
      }),
    [scoped, search, catFilter]
  );

  const totalKb = scoped.reduce((s, f) => s + f.sizeKb, 0);
  const expiringSoon = scoped.filter((f) => f.expiryDate && f.expiryDate <= "2027-01-20").length;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Finance & Documents" }, { label: "File Library" }]}
        title="File Library"
        description="Manage building documents, contracts, manuals, and resident-shared files"
        actions={
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <Button
                variant="danger"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" /> Delete ({selectedIds.length})
              </Button>
            )}
            <Button variant="primary" onClick={() => setUploadOpen(true)}>
              <Plus className="h-4 w-4" /> Upload File
            </Button>
          </div>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Files", value: scoped.length },
          { label: "Total Size", value: totalKb >= 1024 ? `${(totalKb / 1024).toFixed(1)} MB` : `${totalKb} KB` },
          { label: "Shared with Tenants", value: scoped.filter((f) => f.visibleToTenants).length, tone: "info" },
          { label: "Expiring Soon", value: expiringSoon, tone: expiringSoon > 0 ? "warning" : "success" },
          { label: "Confidential", value: scoped.filter((f) => f.confidential).length },
        ]}
      />

      <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search file title, filename, or tag...">
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-48">
          <option value="All">All Categories</option>
          {["Picture", "Drawing", "Catalog", "Contract", "Invoice", "Report"].map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </FilterToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-8 w-8" />}
          title="No files found"
          action={<Button variant="primary" onClick={() => setUploadOpen(true)}>Upload File</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all files"
                    checked={selectedIds.length === filtered.length && filtered.length > 0}
                    onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((f) => f.id) : [])}
                    className="accent-[var(--accent)]"
                  />
                </th>
                <th className="px-5 py-3.5">File</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Belongs To</th>
                <th className="px-5 py-3.5">Size</th>
                <th className="px-5 py-3.5">Visibility</th>
                <th className="px-5 py-3.5">Uploaded</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${f.title}`}
                      checked={selectedIds.includes(f.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, f.id] : prev.filter((id) => id !== f.id)
                        )
                      }
                      className="accent-[var(--accent)]"
                    />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--surface-subtle)] text-[var(--accent)]">
                        {f.category === "Picture" ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="font-medium">{f.title}</div>
                        <div className="text-[13px] font-mono text-[var(--fg-subtle)]">{f.fileName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5"><Badge>{f.category}</Badge></td>
                  {/* Fixed raw Building #4 -> clickable building name */}
                  <td className="px-5 py-3.5">
                    <Link href={`/buildings/${f.buildingId}`} className="font-medium text-[var(--accent)] hover:underline">
                      {getBuildingName(f.buildingId)}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{f.sizeKb} KB</td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-1">
                      {f.visibleToTenants && <Badge tone="info">Tenant Visible</Badge>}
                      {f.confidential && <Badge tone="warning">Confidential</Badge>}
                      {!f.visibleToTenants && !f.confidential && <Badge>Staff Only</Badge>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">
                    {formatDate(f.uploadedAt, locale)}
                    {f.expiryDate && <div className="text-xs font-medium text-amber-700 dark:text-amber-300">Exp {formatDate(f.expiryDate, locale)}</div>}
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={f.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    {f.fileUrl ? (
                      <a
                        href={f.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                      >
                        Open
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-[var(--fg-subtle)]">Metadata</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={`Delete ${selectedIds.length} File(s)?`}
        description="Selected files will be permanently removed from the File Library. This action cannot be undone."
        confirmLabel={`Delete (${selectedIds.length})`}
        tone="danger"
        onConfirm={async () => {
          const count = selectedIds.length;
          const ok = await deleteFiles(selectedIds);
          if (ok) {
            toast.success(`Deleted ${count} file(s)`);
            setSelectedIds([]);
          }
        }}
      />

      {/* Streamlined 2-Step Real Cloud Upload Wizard */}
      <WizardModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload File to Library"
        subtitle="Upload real documents & images directly to Supabase Cloud Storage (max 10 MB)"
        submitLabel="Save to Library"
        onSubmit={async () => {
          const ok = await addFile({
            buildingId: form.buildingId || defaultBuilding,
            title: form.title || form.fileName,
            fileName: form.fileName,
            fileUrl: form.fileUrl || undefined,
            category: form.category,
            sizeKb: form.sizeKb || 120,
            status: form.status,
            uploadedBy: currentUser?.name ?? "Kenji Takahashi",
            expiryDate: form.expiryDate || undefined,
            visibleToTenants: form.visibleToTenants,
            confidential: form.confidential,
            tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
          });
          if (ok) {
            toast.success(`Saved "${form.title || form.fileName}" to File Library`);
            setForm({
              buildingId: defaultBuilding,
              fileName: "",
              fileUrl: "",
              sizeKb: 0,
              title: "",
              category: "Contract",
              status: "Active",
              expiryDate: "",
              visibleToTenants: false,
              confidential: false,
              tagsText: "",
            });
            setUploadOpen(false);
          }
        }}
        steps={[
          {
            id: "file",
            title: "Select File",
            validate: () => {
              if (uploadingFile) {
                toast.info("Please wait for the cloud upload to finish");
                return false;
              }
              if (!form.fileName.trim()) {
                toast.error("Please choose a file to upload first");
                return false;
              }
              return true;
            },
          },
          { id: "details", title: "Details & Permissions" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.csv,.txt,.docx,.xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleRealFileSelect(file);
                    e.target.value = "";
                  }}
                />
                <div
                  onClick={() => !uploadingFile && fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/30 p-7 text-center hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)]/60 transition-colors cursor-pointer"
                >
                  <Upload className="mb-2 h-7 w-7 text-[var(--accent)]" />
                  <div className="text-sm font-semibold">
                    {uploadingFile
                      ? "Uploading file to cloud storage..."
                      : form.fileUrl
                        ? `Uploaded: ${form.fileName} (${form.sizeKb} KB)`
                        : "Click to choose PDF, Word, Excel, CSV, or Image (max 10 MB)"}
                  </div>
                  <p className="mt-1 text-xs text-[var(--fg-muted)]">
                    {form.fileUrl
                      ? "Stored securely in Supabase Storage · Click again to replace"
                      : "Files are saved live in cloud storage with direct preview links"}
                  </p>
                  <div className="mt-3">
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      disabled={uploadingFile}
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      {uploadingFile ? "Uploading..." : form.fileUrl ? "Replace File" : "Choose File"}
                    </Button>
                  </div>
                </div>
                <FieldLabel label="Filename" required>
                  <Input
                    value={form.fileName}
                    onChange={(e) => setForm((f) => ({ ...f, fileName: e.target.value }))}
                    placeholder="Select a file above or enter filename"
                  />
                </FieldLabel>
              </div>
            );
          }
          return (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FieldLabel label="File Title" required>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </FieldLabel>
              <FieldLabel label="Building" required>
                <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
                  {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </FieldLabel>
              <FieldLabel label="Category" required>
                <Select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as LibraryFile["category"] }))}>
                  {["Picture", "Drawing", "Catalog", "Contract", "Invoice", "Report"].map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </FieldLabel>
              <FieldLabel label="Expiry Date (Optional)">
                <Input type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} />
              </FieldLabel>
              <FieldLabel label="Tags (comma-separated)" className="sm:col-span-2">
                <Input value={form.tagsText} onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))} placeholder="safety, compliance, 2026" />
              </FieldLabel>
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
                <Checkbox checked={form.visibleToTenants} onChange={(v) => setForm((f) => ({ ...f, visibleToTenants: v }))} label="Visible to Tenants" />
                <Checkbox checked={form.confidential} onChange={(v) => setForm((f) => ({ ...f, confidential: v }))} label="Mark as Confidential" />
              </div>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
