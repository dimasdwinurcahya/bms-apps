"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MuiAvatar from "@mui/material/Avatar";
import MuiBadge from "@mui/material/Badge";
import MuiCircularProgress from "@mui/material/CircularProgress";
import MuiIconButton from "@mui/material/IconButton";
import {
  ArrowLeftRight,
  Bell,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  ConciergeBell,
  Copy,
  CreditCard,
  Download,
  Home,
  Image as ImageIcon,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  UtensilsCrossed,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { DEMO_ACCOUNTS, ROLE_META } from "@/lib/rbac";
import { cn, formatDate, formatJPY, getTodayIso } from "@/lib/utils";
import { downloadInvoiceReceiptPdf } from "@/lib/pdf-receipt";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FieldLabel,
  FormattedMessageText,
  Input,
  Modal,
  Select,
  Textarea,
  statusToTone,
} from "@/components/ui/primitives";
import {
  CatalogService,
  Facility,
  FacilityBooking,
  FoodMenuItem,
  InvoiceItem,
  MaintenanceRequest,
  VisitorPass,
} from "@/lib/mock-data";

type ResidentTab = "home" | "amenities" | "activity" | "chat" | "billing";
type AmenitySubTab = "facilities" | "services" | "food";
type ActivitySubTab = "repairs" | "passes";

const STANDARD_TIME_SLOTS = [
  "08:00 - 10:00",
  "10:00 - 12:00",
  "12:00 - 14:00",
  "14:00 - 16:00",
  "16:00 - 18:00",
  "18:00 - 20:00",
];

function parseSlotRange(slot: string): [number, number] | null {
  const m = slot.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const s = Number(m[1]) * 60 + Number(m[2]);
  const e = Number(m[3]) * 60 + Number(m[4]);
  return e > s ? [s, e] : null;
}

function slotsConflict(a: string, b: string): boolean {
  if (a.trim() === b.trim()) return true;
  const ra = parseSlotRange(a);
  const rb = parseSlotRange(b);
  if (!ra || !rb) return false;
  return ra[0] < rb[1] && ra[1] > rb[0];
}

function QrMatrixSvg({ code }: { code: string }) {
  const cells = 11;
  const seed = code.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 7), 13);
  const rects: React.ReactElement[] = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isCorner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= cells - 3) ||
        (r >= cells - 3 && c < 3);
      const isCornerHole =
        (r === 1 && c === 1) ||
        (r === 1 && c === cells - 2) ||
        (r === cells - 2 && c === 1);
      const filled = isCorner
        ? !isCornerHole
        : ((seed + r * 31 + c * 17 + r * c * 13) % 5) < 2;
      if (filled) {
        rects.push(
          <rect
            key={`${r}-${c}`}
            x={c * 14 + 10}
            y={r * 14 + 10}
            width={11}
            height={11}
            rx={2.5}
            fill="currentColor"
          />
        );
      }
    }
  }
  return (
    <svg viewBox="0 0 174 174" className="h-44 w-44 text-[var(--fg)]" aria-label={`QR code for ${code}`}>
      {rects}
    </svg>
  );
}

export default function ResidentPortalPage() {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    locale,
    currentUser,
    authLoading,
    dbSynced,
    realtimeConnected,
    refreshData,
    login,
    logout,
    buildings,
    units,
    tenants,
    leaseAgreements,
    maintenanceRequests,
    workOrders,
    visitorPasses,
    facilities,
    bookings,
    services,
    serviceRequests,
    foodItems,
    announcements,
    chats,
    invoices,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    markThreadNotificationsRead,
    addMaintenanceRequest,
    addVisitorPass,
    updateVisitorPassStatus,
    addBooking,
    updateBookingStatus,
    addServiceRequest,
    sendChatMessage,
    updateInvoiceStatus,
  } = useAppStore();

  const [tab, setTab] = useState<ResidentTab>("home");
  const [amenitySub, setAmenitySub] = useState<AmenitySubTab>("facilities");
  const [activitySub, setActivitySub] = useState<ActivitySubTab>("repairs");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  // Maintenance Request modal + real photo upload
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState("");
  const [reqCategory, setReqCategory] = useState<MaintenanceRequest["category"]>("Plumbing");
  const [reqPriority, setReqPriority] = useState<MaintenanceRequest["priority"]>("Normal");
  const [reqPhotoUrl, setReqPhotoUrl] = useState<string>("");
  const [reqPhotoName, setReqPhotoName] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<{ url: string; title: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Visitor Pass modal state
  const defaultDate = getTodayIso();
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorPurpose, setVisitorPurpose] = useState<VisitorPass["purpose"]>("Personal Visit");
  const [validFrom, setValidFrom] = useState(`${defaultDate} 14:00`);
  const [validUntil, setValidUntil] = useState(`${defaultDate} 18:00`);
  const [qrPass, setQrPass] = useState<VisitorPass | null>(null);

  // Facility Booking modal + live availability state
  const [bookFacility, setBookFacility] = useState<Facility | null>(null);
  const [bookDate, setBookDate] = useState(defaultDate);
  const [bookSlot, setBookSlot] = useState(STANDARD_TIME_SLOTS[2]);
  const [bookGuests, setBookGuests] = useState(2);
  const [bookedSlots, setBookedSlots] = useState<{ timeSlot: string; status: string }[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [cancelBookingTarget, setCancelBookingTarget] = useState<FacilityBooking | null>(null);

  // Service / Food order modal
  const [orderServiceTarget, setOrderServiceTarget] = useState<CatalogService | null>(null);
  const [orderFoodTarget, setOrderFoodTarget] = useState<FoodMenuItem | null>(null);
  const [orderQty, setOrderQty] = useState(1);
  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Confirm dialogs
  const [cancelPassTarget, setCancelPassTarget] = useState<VisitorPass | null>(null);
  const [payInvoiceTarget, setPayInvoiceTarget] = useState<InvoiceItem | null>(null);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [profileOpen]);

  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) {
      router.replace("/signin");
      return;
    }
    if (currentUser.role !== "TENANT" && currentUser.role !== "SUPER_ADMIN") {
      router.replace("/dashboard");
    }
  }, [authLoading, currentUser, router]);

  // Live slot availability lookup whenever booking modal facility or date changes
  useEffect(() => {
    if (!bookFacility || !bookDate) {
      setBookedSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    fetch(
      `/api/facilities/availability?facilityId=${encodeURIComponent(bookFacility.id)}&date=${encodeURIComponent(bookDate)}`,
      { cache: "no-store" }
    )
      .then((r) => (r.ok ? r.json() : { bookedSlots: [] }))
      .then((data) => {
        if (!cancelled) {
          setBookedSlots(Array.isArray(data.bookedSlots) ? data.bookedSlots : []);
        }
      })
      .catch(() => {
        if (!cancelled) setBookedSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookFacility, bookDate]);

  const tenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.tenantId) ?? tenants[0],
    [tenants, currentUser]
  );
  const unit = useMemo(
    () => units.find((u) => u.id === tenant?.unitId) ?? units[0],
    [units, tenant]
  );
  const building = useMemo(
    () =>
      buildings.find((b) => b.id === (tenant?.buildingId ?? currentUser?.assignedBuildingId)) ??
      buildings[0],
    [buildings, tenant, currentUser]
  );
  const activeLease = useMemo(
    () => leaseAgreements.find((l) => l.tenantId === tenant?.id) ?? leaseAgreements[0],
    [leaseAgreements, tenant]
  );
  const myThread = useMemo(
    () => chats.find((c) => c.tenantId === tenant?.id) ?? chats[0],
    [chats, tenant]
  );

  const activeFacilities = useMemo(
    () => facilities.filter((f) => f.status === "Active"),
    [facilities]
  );
  const activeServices = useMemo(
    () => services.filter((s) => s.status === "Active"),
    [services]
  );
  const availableFood = useMemo(
    () => foodItems.filter((f) => f.availability === "Available"),
    [foodItems]
  );

  useEffect(() => {
    if (tab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      if (myThread?.id && notifications.some((n) => !n.read && n.threadId === myThread.id)) {
        void markThreadNotificationsRead(myThread.id);
      }
    }
  }, [tab, myThread?.id, myThread?.messages.length, notifications, markThreadNotificationsRead]);

  if (authLoading || !currentUser || !dbSynced) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--fg)]">
        <MuiCircularProgress size={32} />
        <p className="text-sm font-medium text-[var(--fg-muted)]">
          Loading Resident Portal...
        </p>
      </div>
    );
  }

  const unpaidInvoices = invoices.filter(
    (inv) => inv.status !== "Paid" && inv.status !== "Cancelled"
  );
  const unpaidTotal = unpaidInvoices.reduce(
    (sum, inv) => sum + inv.lineItems.reduce((s, li) => s + li.amount, 0),
    0
  );
  const openRequestsCount = maintenanceRequests.filter((r) => r.status !== "Resolved").length;
  const activePassesCount = visitorPasses.filter(
    (p) => p.status === "Approved" || p.status === "Pending Approval" || p.status === "Checked In"
  ).length;
  const activeBookingsCount = bookings.filter((b) => b.status !== "Cancelled").length;
  const openServiceOrdersCount = serviceRequests.filter(
    (sr) => sr.status !== "Completed" && sr.status !== "Cancelled"
  ).length;

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "maintenance");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Photo upload failed");
        return;
      }
      setReqPhotoUrl(data.url);
      setReqPhotoName(data.fileName);
      toast.success("Photo attached to maintenance report");
    } catch {
      toast.error("Network error while uploading photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) {
      toast.error("Please describe the issue.");
      return;
    }
    const ok = await addMaintenanceRequest({
      buildingId: building?.id ?? "bld-4",
      unitNumber: unit?.unitNumber ?? "108",
      tenantName: tenant?.name ?? currentUser.name,
      title: reqTitle.trim(),
      category: reqCategory,
      priority: reqPriority,
      status: "New",
      photoUrl: reqPhotoUrl || undefined,
    });
    if (ok) {
      toast.success("Maintenance request submitted");
      setReqTitle("");
      setReqPhotoUrl("");
      setReqPhotoName("");
      setReqModalOpen(false);
      setTab("activity");
      setActivitySub("repairs");
    }
  };

  const handleSubmitPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) {
      toast.error("Please enter the visitor's name.");
      return;
    }
    const ok = await addVisitorPass({
      buildingId: building?.id ?? "bld-4",
      tenantId: tenant?.id ?? currentUser.tenantId ?? "ten-2",
      unitNumber: unit?.unitNumber ?? "108",
      visitorName: visitorName.trim(),
      visitorPhone: visitorPhone.trim() || "+81 90-0000-0000",
      purpose: visitorPurpose,
      validFrom,
      validUntil,
      status: "Pending Approval",
    });
    if (ok) {
      toast.success("Visitor pass requested (Pending Front Desk approval)");
      setVisitorName("");
      setVisitorPhone("");
      setPassModalOpen(false);
      setTab("activity");
      setActivitySub("passes");
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookFacility) return;
    if (!bookDate || !bookSlot) {
      toast.error("Please select a date and time slot.");
      return;
    }
    setSubmittingBooking(true);
    const range = parseSlotRange(bookSlot);
    const hours = range ? Math.max(1, (range[1] - range[0]) / 60) : 2;
    const totalAmount =
      bookFacility.ratePeriod === "Hour"
        ? Math.round(bookFacility.rateAmount * hours)
        : bookFacility.rateAmount;

    const ok = await addBooking({
      buildingId: bookFacility.buildingId,
      facilityId: bookFacility.id,
      tenantName: tenant?.name ?? currentUser.name,
      unitNumber: unit?.unitNumber ?? "108",
      date: bookDate,
      timeSlot: bookSlot,
      guests: bookGuests,
      totalAmount,
      status: bookFacility.requiresApproval ? "Pending" : "Confirmed",
    });
    setSubmittingBooking(false);
    if (ok) {
      toast.success(
        bookFacility.requiresApproval
          ? `Booking requested for ${bookFacility.name} (Pending approval)`
          : `Confirmed ${bookFacility.name} for ${bookDate} (${bookSlot})`
      );
      setBookFacility(null);
    }
  };

  const handleSubmitServiceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderServiceTarget && !orderFoodTarget) return;
    setSubmittingOrder(true);

    const ok = orderServiceTarget
      ? await addServiceRequest({
          buildingId: building?.id ?? "bld-4",
          serviceId: orderServiceTarget.id,
          serviceName: orderServiceTarget.name,
          serviceKind: orderServiceTarget.serviceKind,
          tenantId: tenant?.id ?? currentUser.tenantId ?? "ten-2",
          tenantName: tenant?.name ?? currentUser.name,
          unitNumber: unit?.unitNumber ?? "108",
          requestType: "On-Demand",
          quantity: orderQty,
          unitPrice: orderServiceTarget.amount,
          totalAmount: orderQty * orderServiceTarget.amount,
          status: "Pending",
          notes: orderNotes.trim() || undefined,
        })
      : orderFoodTarget
        ? await addServiceRequest({
            buildingId: building?.id ?? "bld-4",
            serviceId: orderFoodTarget.id,
            serviceName: `Food: ${orderFoodTarget.nameEn}`,
            serviceKind: "Concierge Service",
            tenantId: tenant?.id ?? currentUser.tenantId ?? "ten-2",
            tenantName: tenant?.name ?? currentUser.name,
            unitNumber: unit?.unitNumber ?? "108",
            requestType: "On-Demand",
            quantity: orderQty,
            unitPrice: orderFoodTarget.basePrice,
            totalAmount: orderQty * orderFoodTarget.basePrice,
            status: "Pending",
            notes: orderNotes.trim() || `Deliver to Unit ${unit?.unitNumber ?? "108"}`,
          })
        : false;

    setSubmittingOrder(false);
    if (ok) {
      toast.success(
        orderServiceTarget
          ? `Ordered ${orderServiceTarget.name} (sent to Front Desk)`
          : `Food order placed for ${orderFoodTarget?.nameEn}`
      );
      setOrderServiceTarget(null);
      setOrderFoodTarget(null);
      setOrderQty(1);
      setOrderNotes("");
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    const ok = await sendChatMessage(myThread?.id, text);
    if (ok) toast.success("Message sent to Front Desk");
  };

  const handleQuickSwitch = async (email: string, password: string) => {
    setSwitchingRole(true);
    const res = await login(email, password);
    setSwitchingRole(false);
    setProfileOpen(false);
    if (res.ok && res.user) {
      toast.success(`Switched to ${res.user.name} (${ROLE_META[res.user.role].label})`);
      router.push(ROLE_META[res.user.role].homePath);
    }
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    await logout();
    toast.success("Signed out");
    router.push("/signin");
  };

  const getFacilityName = (facilityId: string) =>
    facilities.find((f) => f.id === facilityId)?.name ?? "Facility";

  const unreadResidentNotifs = notifications.filter((n) => !n.read);
  const unreadResidentChatCount = unreadResidentNotifs.filter((n) => n.type === "chat").length;

  const navItems: {
    id: ResidentTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "home", label: "Home", icon: Home },
    {
      id: "amenities",
      label: "Amenities",
      icon: Sparkles,
      badge: activeBookingsCount + openServiceOrdersCount || undefined,
    },
    {
      id: "activity",
      label: "Activity",
      icon: Wrench,
      badge: openRequestsCount + activePassesCount || undefined,
    },
    { id: "chat", label: "Chat", icon: MessageSquare, badge: unreadResidentChatCount || undefined },
    { id: "billing", label: "Billing", icon: Receipt, badge: unpaidInvoices.length || undefined },
  ];

  const isSlotBooked = (slot: string) => {
    if (!bookFacility || bookFacility.allowOverlap) return false;
    return bookedSlots.some((b) => slotsConflict(b.timeSlot, slot));
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      {/* Sticky M3 Resident Top App Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-3.5 sm:px-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-fg)]">
              S
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[var(--fg)] whitespace-nowrap sm:hidden">
                  SORA
                </span>
                <span className="hidden sm:inline text-[15px] font-semibold tracking-tight text-[var(--fg)] whitespace-nowrap">
                  Sora Resident
                </span>
                <Badge tone="success" className="shrink-0">
                  Unit {unit?.unitNumber ?? "108"}
                </Badge>
                {realtimeConnected && (
                  <span
                    title="Real-time sync connected"
                    className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--fg-muted)]">
                {building?.name ?? "Sunset Residences"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {/* Resident Notifications Bell */}
            <div className="relative">
              <MuiIconButton
                aria-label="Resident notifications"
                sx={{ width: 44, height: 44 }}
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((v) => !v);
                }}
              >
                <MuiBadge badgeContent={unreadResidentNotifs.length} color="error">
                  <Bell className="h-5 w-5" />
                </MuiBadge>
              </MuiIconButton>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent"
                    aria-hidden="true"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                      <span className="text-sm font-semibold">
                        Notifications {unreadResidentNotifs.length > 0 ? `(${unreadResidentNotifs.length})` : ""}
                      </span>
                      {unreadResidentNotifs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllNotificationsRead()}
                          className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-[var(--border)] max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center text-xs text-[var(--fg-muted)]">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.read) void markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.type === "chat") setTab("chat");
                              else if (n.type === "pass" || n.type === "maintenance") {
                                setTab("activity");
                                setActivitySub(n.type === "pass" ? "passes" : "repairs");
                              }
                            }}
                            className={cn(
                              "w-full px-4 py-3 text-left hover:bg-[var(--surface-subtle)] cursor-pointer",
                              !n.read && "bg-[var(--accent-soft)]/35"
                            )}
                          >
                            <div className="flex items-center gap-1.5">
                              {!n.read && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                              )}
                              <span className="truncate text-sm font-medium text-[var(--fg)]">
                                {n.title}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-[var(--fg-muted)]">
                              {n.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <MuiIconButton
              aria-label="Refresh resident data"
              className="!hidden sm:!inline-flex"
              sx={{ width: 44, height: 44 }}
              onClick={async () => {
                await refreshData({ force: true });
                toast.success("Synced latest updates");
              }}
            >
              <RefreshCw className="h-4 w-4" />
            </MuiIconButton>

            <MuiIconButton
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              sx={{ width: 44, height: 44 }}
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </MuiIconButton>

            {/* Profile & Quick Switch Role Menu */}
            <div className="relative">
              <MuiIconButton
                aria-label="Resident account menu"
                onClick={() => setProfileOpen((v) => !v)}
                sx={{ width: 44, height: 44, p: 0.5 }}
              >
                <MuiAvatar
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: "var(--accent)",
                    color: "var(--accent-fg)",
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                  }}
                >
                  {currentUser.avatarInitials}
                </MuiAvatar>
              </MuiIconButton>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent"
                    aria-hidden="true"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl">
                    <div className="rounded-2xl bg-[var(--surface-subtle)] p-3.5">
                      <div className="text-sm font-semibold text-[var(--fg)]">{currentUser.name}</div>
                      <div className="text-xs text-[var(--fg-muted)]">{currentUser.email}</div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Badge tone="success">Resident · Unit {unit?.unitNumber ?? "108"}</Badge>
                        {realtimeConnected && <Badge tone="info">Live Sync</Badge>}
                      </div>
                    </div>

                    <div className="mt-3 px-1">
                      <div className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                        <ArrowLeftRight className="h-3 w-3" />
                        Quick Switch Role
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {DEMO_ACCOUNTS.map((acc) => {
                          const isCurrent = acc.role === currentUser.role;
                          return (
                            <button
                              key={acc.role}
                              type="button"
                              disabled={switchingRole || isCurrent}
                              onClick={() => handleQuickSwitch(acc.email, acc.password)}
                              className={cn(
                                "min-h-[38px] rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer text-left truncate",
                                isCurrent
                                  ? "border-[var(--accent)] bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] cursor-default"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]"
                              )}
                            >
                              {ROLE_META[acc.role].shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-[var(--border)] pt-2">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm text-[#B3261E] dark:text-[#F2B8B5] hover:bg-rose-500/10 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Pill Navigation Strip */}
        <div className="hidden md:block border-t border-[var(--border)] bg-[var(--surface)]/60">
          <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-fg)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Mobile-First Content Container */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-5 md:pb-10 space-y-5">
        {/* TAB 1: HOME */}
        {tab === "home" && (
          <>
            {/* Hero Unit & Residence Card */}
            <div className="rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[#0842A0] to-[#0B57D0] p-5 sm:p-6 text-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                  <Building2 className="h-3.5 w-3.5" />
                  {building?.name ?? "Sunset Residences"}
                </span>
                <span className="rounded-full bg-black/25 border border-white/25 px-3 py-1 text-xs font-semibold text-white whitespace-nowrap">
                  {activeLease?.status ?? "Active"} Lease
                </span>
              </div>

              <h1 className="mt-3.5 text-2xl font-semibold tracking-tight leading-snug">
                Welcome home, {tenant?.name.split(" ")[0] ?? currentUser.name}
              </h1>
              <p className="mt-1 text-sm text-white/90">
                Unit {unit?.unitNumber ?? "108"} · {unit?.designation ?? "2LDK"} · {unit?.sizeSqm ?? 58} m²
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-black/20 p-3">
                  <div className="text-xs font-medium text-white/85 whitespace-nowrap">Unpaid</div>
                  <div className="mt-1 text-base font-semibold tabular-nums truncate">
                    {formatJPY(unpaidTotal)}
                  </div>
                </div>
                <div className="rounded-2xl bg-black/20 p-3">
                  <div className="text-xs font-medium text-white/85 whitespace-nowrap">Bookings</div>
                  <div className="mt-1 text-base font-semibold tabular-nums">
                    {activeBookingsCount}
                  </div>
                </div>
                <div className="rounded-2xl bg-black/20 p-3">
                  <div className="text-xs font-medium text-white/85 whitespace-nowrap">Requests</div>
                  <div className="mt-1 text-base font-semibold tabular-nums">
                    {openRequestsCount}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions (2x2 on mobile, 4-col on desktop) */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setReqModalOpen(true)}
                className="flex flex-col items-start gap-2.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--fg)]">Report Issue</div>
                  <div className="text-xs text-[var(--fg-muted)]">With photo upload</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab("amenities");
                  setAmenitySub("facilities");
                }}
                className="flex flex-col items-start gap-2.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-[var(--accent)]">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--fg)]">Book Facility</div>
                  <div className="text-xs text-[var(--fg-muted)]">Live slot availability</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab("amenities");
                  setAmenitySub("services");
                }}
                className="flex flex-col items-start gap-2.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <ConciergeBell className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--fg)]">Concierge &amp; Food</div>
                  <div className="text-xs text-[var(--fg-muted)]">Services &amp; dining</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPassModalOpen(true)}
                className="flex flex-col items-start gap-2.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-700 dark:text-violet-300">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--fg)]">Guest QR Pass</div>
                  <div className="text-xs text-[var(--fg-muted)]">Invite lobby visitor</div>
                </div>
              </button>
            </div>

            {/* Building Announcements */}
            <Card className="p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="text-base font-semibold text-[var(--fg)]">
                    Building Announcements
                  </h2>
                </div>
                <Badge tone="neutral">{announcements.length}</Badge>
              </div>
              {announcements.length === 0 ? (
                <p className="text-sm text-[var(--fg-muted)]">
                  No active announcements for your building.
                </p>
              ) : (
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--fg)]">{a.title}</span>
                        <Badge tone={statusToTone(a.priority)}>{a.priority}</Badge>
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--fg-muted)]">{a.content}</p>
                      <div className="mt-2 text-xs text-[var(--fg-subtle)]">
                        {a.type} · Published {formatDate(a.createdAt, locale)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}

        {/* TAB 2: AMENITIES, CONCIERGE SERVICES & FOOD ORDERING */}
        {tab === "amenities" && (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold text-[var(--fg)]">Amenities &amp; Services</h1>
                <p className="text-sm text-[var(--fg-muted)]">
                  Reserve building facilities, order concierge services, or request room dining
                </p>
              </div>
              {/* M3 Segmented Sub-Tab Switcher */}
              <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 self-start">
                {(
                  [
                    { id: "facilities", label: "Facilities", icon: CalendarDays },
                    { id: "services", label: "Services", icon: ConciergeBell },
                    { id: "food", label: "Food", icon: UtensilsCrossed },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = amenitySub === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAmenitySub(item.id)}
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                        active
                          ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SUB-TAB 2A: FACILITIES & ANTI-CONFLICT BOOKINGS */}
            {amenitySub === "facilities" && (
              <div className="space-y-5">
                {activeFacilities.length === 0 ? (
                  <Card className="p-8 text-center">
                    <CalendarDays className="mx-auto h-8 w-8 text-[var(--fg-subtle)]" />
                    <h3 className="mt-3 text-base font-semibold">No bookable facilities</h3>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">
                      Facilities configured for {building?.name} will appear here.
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {activeFacilities.map((fac) => (
                      <Card key={fac.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Badge tone="info">{fac.type}</Badge>
                              <h3 className="mt-1.5 text-base font-semibold text-[var(--fg)]">
                                {fac.name}
                              </h3>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-sm font-bold text-[var(--accent)] tabular-nums">
                                {fac.rateAmount > 0 ? formatJPY(fac.rateAmount) : "Complimentary"}
                              </div>
                              {fac.rateAmount > 0 && (
                                <div className="text-[11px] text-[var(--fg-subtle)]">
                                  per {fac.ratePeriod.toLowerCase()}
                                </div>
                              )}
                            </div>
                          </div>
                          <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                            {fac.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-[var(--fg-muted)]">
                            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1">
                              Up to {fac.maxPeople} guests
                            </span>
                            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1">
                              {fac.requiresApproval ? "Manager approval" : "Instant confirm"}
                            </span>
                            {!fac.allowOverlap && (
                              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-300 font-medium">
                                Exclusive slot
                              </span>
                            )}
                          </div>
                        </div>

                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          onClick={() => {
                            setBookFacility(fac);
                            setBookDate(defaultDate);
                            setBookSlot(STANDARD_TIME_SLOTS[2]);
                            setBookGuests(Math.min(2, fac.maxPeople));
                          }}
                        >
                          <CalendarDays className="h-4 w-4" />
                          Check Slots &amp; Book
                        </Button>
                      </Card>
                    ))}
                  </div>
                )}

                {/* My Facility Bookings */}
                <Card className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                      My Reservations ({bookings.length})
                    </h2>
                  </div>
                  {bookings.length === 0 ? (
                    <p className="text-sm text-[var(--fg-muted)]">
                      You have no facility bookings yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {bookings.map((bk) => (
                        <div
                          key={bk.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-3.5"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[var(--fg)]">
                                {getFacilityName(bk.facilityId)}
                              </span>
                              <Badge tone={statusToTone(bk.status)}>{bk.status}</Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                              <span>{formatDate(bk.date, locale)}</span>
                              <span>·</span>
                              <span className="font-medium text-[var(--fg)]">{bk.timeSlot}</span>
                              <span>·</span>
                              <span>{bk.guests} guests</span>
                              {bk.totalAmount > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold tabular-nums">
                                    {formatJPY(bk.totalAmount)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          {bk.status !== "Cancelled" && (
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => setCancelBookingTarget(bk)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* SUB-TAB 2B: CONCIERGE & BUILDING SERVICES */}
            {amenitySub === "services" && (
              <div className="space-y-5">
                {activeServices.length === 0 ? (
                  <Card className="p-8 text-center">
                    <ConciergeBell className="mx-auto h-8 w-8 text-[var(--fg-subtle)]" />
                    <h3 className="mt-3 text-base font-semibold">No services available</h3>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {activeServices.map((srv) => (
                      <Card key={srv.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Badge tone={srv.serviceKind === "Concierge Service" ? "accent" : "neutral"}>
                                {srv.category}
                              </Badge>
                              <h3 className="mt-1.5 text-base font-semibold text-[var(--fg)]">
                                {srv.name}
                              </h3>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-sm font-bold text-[var(--accent)] tabular-nums">
                                {formatJPY(srv.amount)}
                              </div>
                              <div className="text-[11px] text-[var(--fg-subtle)]">
                                {srv.billingType}
                              </div>
                            </div>
                          </div>
                          <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                            {srv.description}
                          </p>
                        </div>

                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          onClick={() => {
                            setOrderServiceTarget(srv);
                            setOrderFoodTarget(null);
                            setOrderQty(1);
                            setOrderNotes("");
                          }}
                        >
                          <Plus className="h-4 w-4" />
                          Order Service
                        </Button>
                      </Card>
                    ))}
                  </div>
                )}

                {/* My Service & Food Orders */}
                <Card className="p-5">
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                    My Service &amp; Dining Orders ({serviceRequests.length})
                  </h2>
                  {serviceRequests.length === 0 ? (
                    <p className="text-sm text-[var(--fg-muted)]">No service orders placed yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {serviceRequests.map((sr) => (
                        <div
                          key={sr.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-3.5"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[var(--fg-subtle)]">{sr.code}</span>
                              <span className="text-sm font-semibold text-[var(--fg)]">
                                {sr.serviceName} ×{sr.quantity}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--fg-muted)]">
                              {formatDate(sr.createdAt, locale)} · {formatJPY(sr.totalAmount)}
                              {sr.notes ? ` · ${sr.notes}` : ""}
                            </div>
                          </div>
                          <Badge tone={statusToTone(sr.status)}>{sr.status}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* SUB-TAB 2C: SMART FOOD MENU */}
            {amenitySub === "food" && (
              <div className="space-y-5">
                {availableFood.length === 0 ? (
                  <Card className="p-8 text-center">
                    <UtensilsCrossed className="mx-auto h-8 w-8 text-[var(--fg-subtle)]" />
                    <h3 className="mt-3 text-base font-semibold">Kitchen menu unavailable</h3>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {availableFood.map((dish) => (
                      <Card key={dish.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-semibold text-[var(--fg)]">
                                {dish.nameEn}
                              </h3>
                              {dish.nameJa && (
                                <div className="text-xs text-[var(--fg-subtle)]">{dish.nameJa}</div>
                              )}
                            </div>
                            <div className="text-sm font-bold text-[var(--accent)] tabular-nums shrink-0">
                              {formatJPY(dish.basePrice)}
                            </div>
                          </div>
                          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                            {dish.ingredients}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5">
                              <Clock className="h-3 w-3" /> {dish.prepTimeMinutes}m
                            </span>
                            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5">
                              {dish.calories} kcal
                            </span>
                            {dish.dietaryTags.slice(0, 2).map((tag) => (
                              <Badge key={tag} tone="success">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          onClick={() => {
                            setOrderFoodTarget(dish);
                            setOrderServiceTarget(null);
                            setOrderQty(1);
                            setOrderNotes("");
                          }}
                        >
                          <UtensilsCrossed className="h-4 w-4" />
                          Order to Unit {unit?.unitNumber ?? "108"}
                        </Button>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* TAB 3: ACTIVITY (MAINTENANCE REQUESTS + VISITOR PASSES) */}
        {tab === "activity" && (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 self-start">
                <button
                  type="button"
                  onClick={() => setActivitySub("repairs")}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer",
                    activitySub === "repairs"
                      ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Repairs ({maintenanceRequests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActivitySub("passes")}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer",
                    activitySub === "passes"
                      ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  Visitor Passes ({visitorPasses.length})
                </button>
              </div>

              {activitySub === "repairs" ? (
                <Button variant="primary" onClick={() => setReqModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Report Issue
                </Button>
              ) : (
                <Button variant="primary" onClick={() => setPassModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  New Pass
                </Button>
              )}
            </div>

            {activitySub === "repairs" ? (
              <>
                {maintenanceRequests.length === 0 ? (
                  <Card className="p-8 text-center">
                    <Wrench className="mx-auto h-8 w-8 text-[var(--fg-subtle)]" />
                    <h3 className="mt-3 text-base font-semibold">No maintenance requests</h3>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">
                      Everything looks good in Unit {unit?.unitNumber ?? "108"}. Report an issue anytime.
                    </p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {maintenanceRequests.map((req) => (
                      <Card key={req.id} className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[var(--fg-subtle)]">
                                {req.code}
                              </span>
                              <Badge tone="neutral">{req.category}</Badge>
                              <Badge tone={statusToTone(req.priority)}>{req.priority}</Badge>
                            </div>
                            <h3 className="mt-1.5 text-base font-semibold text-[var(--fg)]">
                              {req.title}
                            </h3>
                            <p className="mt-1 text-xs text-[var(--fg-muted)]">
                              Submitted on {formatDate(req.createdAt, locale)} · Unit {req.unitNumber}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {req.photoUrl && (
                              <button
                                type="button"
                                onClick={() => setPhotoPreview({ url: req.photoUrl!, title: `${req.code} · ${req.title}` })}
                                className="group relative h-14 w-14 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] cursor-zoom-in"
                                aria-label="View attached issue photo"
                              >
                                <img
                                  src={req.photoUrl}
                                  alt={req.title}
                                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                />
                              </button>
                            )}
                            <Badge tone={statusToTone(req.status)}>{req.status}</Badge>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {workOrders.length > 0 && (
                  <Card className="p-5">
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                      Scheduled Work Orders ({workOrders.length})
                    </h2>
                    <div className="space-y-2.5">
                      {workOrders.map((wo) => (
                        <div
                          key={wo.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--surface-subtle)] p-3.5"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[var(--fg)]">
                              {wo.code} · {wo.title}
                            </div>
                            <div className="text-xs text-[var(--fg-muted)]">
                              Technician: {wo.assignee} · Scheduled {formatDate(wo.scheduledDate, locale)}
                            </div>
                          </div>
                          <Badge tone={statusToTone(wo.status)}>{wo.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </>
            ) : (
              <>
                {visitorPasses.length === 0 ? (
                  <Card className="p-8 text-center">
                    <ShieldCheck className="mx-auto h-8 w-8 text-[var(--fg-subtle)]" />
                    <h3 className="mt-3 text-base font-semibold">No visitor passes yet</h3>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">
                      Create a pass to share a QR code with your guest.
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {visitorPasses.map((vp) => (
                      <Card key={vp.id} className="p-4 sm:p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                              {vp.code}
                            </span>
                            <Badge tone={statusToTone(vp.status)}>{vp.status}</Badge>
                          </div>
                          <h3 className="mt-2 text-base font-semibold text-[var(--fg)]">
                            {vp.visitorName}
                          </h3>
                          <p className="text-xs text-[var(--fg-muted)]">
                            {vp.purpose} · {vp.visitorPhone}
                          </p>
                          <div className="mt-3 rounded-2xl bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg-muted)]">
                            <div>
                              From: <strong className="text-[var(--fg)]">{vp.validFrom}</strong>
                            </div>
                            <div>
                              Until: <strong className="text-[var(--fg)]">{vp.validUntil}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => setQrPass(vp)}
                          >
                            <QrCode className="h-4 w-4" />
                            Show QR
                          </Button>
                          {vp.status === "Pending Approval" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setCancelPassTarget(vp)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* TAB 4: 2-WAY LIVE CHAT */}
        {tab === "chat" && (
          <Card className="flex h-[calc(100vh-215px)] md:h-[calc(100vh-230px)] min-h-[420px] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
              <div>
                <h1 className="text-base font-semibold text-[var(--fg)]">
                  Front Desk &amp; Building Concierge
                </h1>
                <p className="text-xs text-[var(--fg-muted)]">
                  {building?.name ?? "Sunset Residences"} ·{" "}
                  {realtimeConnected ? "Instant real-time sync active" : "Direct staff messaging"}
                </p>
              </div>
              <Badge tone={statusToTone(myThread?.status ?? "Open")}>
                {myThread?.status ?? "Open"}
              </Badge>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--surface-subtle)]/40">
              {(myThread?.messages ?? []).length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--fg-muted)]">
                  Start a conversation with Building Management anytime.
                </div>
              ) : (
                myThread?.messages.map((m) => {
                  const isMine = m.sender === "tenant";
                  return (
                    <div
                      key={m.id}
                      className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                    >
                      <span className="mb-1 px-2 text-[11px] font-medium text-[var(--fg-subtle)]">
                        {isMine
                          ? "You"
                          : m.sender === "ai"
                            ? "Sora AI Assistant"
                            : "Building Staff"}{" "}
                        · {m.timestamp}
                      </span>
                      <div
                        className={cn(
                          "max-w-[84%] rounded-3xl px-4 py-2.5 text-sm leading-relaxed",
                          isMine
                            ? "bg-[var(--accent)] text-[var(--accent-fg)] rounded-br-md"
                            : "bg-[var(--surface)] text-[var(--fg)] border border-[var(--border)] rounded-bl-md"
                        )}
                      >
                        <FormattedMessageText text={m.text} />
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSendChat}
              className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Write a message to Front Desk..."
                className="h-11 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
              <Button type="submit" variant="primary" size="md">
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </Card>
        )}

        {/* TAB 5: BILLING & LEASE (WITH REAL PDF RECEIPT DOWNLOAD) */}
        {tab === "billing" && (
          <>
            <div>
              <h1 className="text-xl font-semibold text-[var(--fg)]">Billing &amp; Lease</h1>
              <p className="text-sm text-[var(--fg-muted)]">
                Review active lease agreement, pay monthly invoices in JPY, and download official PDF receipts
              </p>
            </div>

            {activeLease && (
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[var(--fg-subtle)]">
                      {activeLease.leaseNumber}
                    </span>
                    <h2 className="text-base font-semibold text-[var(--fg)]">
                      {activeLease.type} · Unit {unit?.unitNumber ?? "108"}
                    </h2>
                  </div>
                  <Badge tone={statusToTone(activeLease.status)}>{activeLease.status}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
                  <div className="rounded-2xl bg-[var(--surface-subtle)] p-3">
                    <div className="text-xs text-[var(--fg-subtle)]">Monthly Rent</div>
                    <div className="mt-0.5 font-semibold tabular-nums">
                      {formatJPY(activeLease.monthlyRent)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-subtle)] p-3">
                    <div className="text-xs text-[var(--fg-subtle)]">Maintenance</div>
                    <div className="mt-0.5 font-semibold tabular-nums">
                      {formatJPY(activeLease.maintenanceFee)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-subtle)] p-3">
                    <div className="text-xs text-[var(--fg-subtle)]">Lease Term</div>
                    <div className="mt-0.5 text-xs font-semibold leading-snug">
                      <span className="block whitespace-nowrap">
                        {formatDate(activeLease.startDate, locale)}
                      </span>
                      <span className="block whitespace-nowrap text-[var(--fg-muted)]">
                        to {formatDate(activeLease.endDate, locale)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-subtle)] p-3">
                    <div className="text-xs text-[var(--fg-subtle)]">Payment Method</div>
                    <div className="mt-0.5 font-semibold">{activeLease.paymentMethod}</div>
                  </div>
                </div>
              </Card>
            )}

            <div className="space-y-3">
              {invoices.map((inv) => {
                const total = inv.lineItems.reduce((sum, li) => sum + li.amount, 0);
                const isPaid = inv.status === "Paid";
                return (
                  <Card key={inv.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--fg-subtle)]">
                            {inv.invoiceNumber}
                          </span>
                          <Badge tone={statusToTone(inv.status)}>{inv.status}</Badge>
                        </div>
                        <div className="mt-1 text-lg font-semibold tabular-nums text-[var(--fg)]">
                          {formatJPY(total)}
                        </div>
                        <p className="text-xs text-[var(--fg-muted)]">
                          Period: {formatDate(inv.periodStart, locale)} –{" "}
                          {formatDate(inv.periodEnd, locale)} · Due {formatDate(inv.dueDate, locale)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            downloadInvoiceReceiptPdf(inv, building?.name ?? "Sunset Residences");
                            toast.success(`Downloaded SORA-${inv.invoiceNumber}.pdf`);
                          }}
                        >
                          <Download className="h-4 w-4" />
                          PDF
                        </Button>
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            Paid
                          </span>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setPayInvoiceTarget(inv)}
                          >
                            <CreditCard className="h-4 w-4" />
                            Pay Now
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 divide-y divide-[var(--border)] rounded-2xl bg-[var(--surface-subtle)] px-3.5 py-1 text-xs">
                      {inv.lineItems.map((li, idx) => (
                        <div key={idx} className="flex items-center justify-between py-2">
                          <span className="text-[var(--fg-muted)]">{li.description}</span>
                          <span className="font-medium tabular-nums text-[var(--fg)]">
                            {formatJPY(li.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </main>

      {/* Mobile M3 Bottom Navigation Bar (Strictly 5 items) */}
      <nav
        aria-label="Resident Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-20 flex h-[68px] items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 backdrop-blur-md md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-1 cursor-pointer"
            >
              <span
                className={cn(
                  "relative flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                  active
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                    : "text-[var(--fg-muted)]"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.badge !== undefined && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-fg)]">
                    {item.badge}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "text-[11px] leading-none",
                  active ? "font-semibold text-[var(--fg)]" : "font-medium text-[var(--fg-muted)]"
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Confirm Cancel Facility Booking */}
      <ConfirmDialog
        open={Boolean(cancelBookingTarget)}
        onClose={() => setCancelBookingTarget(null)}
        title="Cancel Facility Booking?"
        description={
          cancelBookingTarget
            ? `Release your ${getFacilityName(cancelBookingTarget.facilityId)} slot on ${cancelBookingTarget.date} (${cancelBookingTarget.timeSlot})?`
            : ""
        }
        confirmLabel="Cancel Booking"
        tone="danger"
        onConfirm={async () => {
          if (!cancelBookingTarget) return;
          const ok = await updateBookingStatus(cancelBookingTarget.id, "Cancelled");
          if (ok) toast.info("Facility booking cancelled");
        }}
      />

      {/* Confirm Cancel Visitor Pass */}
      <ConfirmDialog
        open={Boolean(cancelPassTarget)}
        onClose={() => setCancelPassTarget(null)}
        title="Cancel Visitor Pass?"
        description={
          cancelPassTarget
            ? `Cancel pass ${cancelPassTarget.code} for ${cancelPassTarget.visitorName}? The QR code will no longer be valid at the lobby.`
            : ""
        }
        confirmLabel="Cancel Pass"
        tone="danger"
        onConfirm={async () => {
          if (!cancelPassTarget) return;
          const ok = await updateVisitorPassStatus(cancelPassTarget.id, "Expired");
          if (ok) toast.info(`Cancelled pass ${cancelPassTarget.code}`);
        }}
      />

      {/* Confirm Invoice Payment */}
      <ConfirmDialog
        open={Boolean(payInvoiceTarget)}
        onClose={() => setPayInvoiceTarget(null)}
        title="Confirm Payment"
        description={
          payInvoiceTarget
            ? `Pay ${formatJPY(
                payInvoiceTarget.lineItems.reduce((s, li) => s + li.amount, 0)
              )} for invoice ${payInvoiceTarget.invoiceNumber} via ${activeLease?.paymentMethod ?? "registered payment method"}?`
            : ""
        }
        confirmLabel="Confirm & Pay"
        onConfirm={async () => {
          if (!payInvoiceTarget) return;
          const ok = await updateInvoiceStatus(payInvoiceTarget.id, "Paid");
          if (ok) toast.success(`Invoice ${payInvoiceTarget.invoiceNumber} paid in full`);
        }}
      />

      {/* Modal: Book Facility with Live Anti-Conflict Availability */}
      <Modal
        open={Boolean(bookFacility)}
        onClose={() => setBookFacility(null)}
        title={bookFacility ? `Book ${bookFacility.name}` : "Book Facility"}
        subtitle={
          bookFacility
            ? `${bookFacility.type} · Max ${bookFacility.maxPeople} guests · ${
                bookFacility.rateAmount > 0
                  ? `${formatJPY(bookFacility.rateAmount)} / ${bookFacility.ratePeriod.toLowerCase()}`
                  : "Complimentary"
              }`
            : ""
        }
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBookFacility(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={submittingBooking || isSlotBooked(bookSlot)}
              onClick={handleSubmitBooking}
            >
              {submittingBooking ? "Booking..." : "Confirm Booking"}
            </Button>
          </>
        }
      >
        {bookFacility && (
          <form onSubmit={handleSubmitBooking} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Date" required>
                <Input
                  type="date"
                  value={bookDate}
                  min={defaultDate}
                  onChange={(e) => setBookDate(e.target.value)}
                />
              </FieldLabel>
              <FieldLabel label="Guests">
                <Input
                  type="number"
                  min={bookFacility.minPeople}
                  max={bookFacility.maxPeople}
                  value={bookGuests}
                  onChange={(e) => setBookGuests(Math.max(1, Number(e.target.value) || 1))}
                />
              </FieldLabel>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--fg)]">
                  Select Time Slot {loadingSlots ? "(Checking...)" : ""}
                </span>
                {!bookFacility.allowOverlap && (
                  <span className="text-[11px] text-[var(--fg-subtle)]">
                    Live anti-conflict check
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STANDARD_TIME_SLOTS.map((slot) => {
                  const taken = isSlotBooked(slot);
                  const selected = bookSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={taken}
                      onClick={() => setBookSlot(slot)}
                      className={cn(
                        "flex min-h-[44px] flex-col items-center justify-center rounded-2xl border px-2 py-2 text-xs font-semibold transition-colors",
                        taken
                          ? "border-rose-500/25 bg-rose-500/8 text-[var(--fg-subtle)] cursor-not-allowed line-through"
                          : selected
                            ? "border-[var(--accent)] bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] cursor-pointer"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                      )}
                    >
                      <span>{slot}</span>
                      {taken && (
                        <span className="text-[10px] font-medium text-[#B3261E] dark:text-[#F2B8B5] no-underline">
                          Booked
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="text-[var(--fg-muted)]">Estimated Fee (2 hrs)</span>
              <span className="font-bold text-[var(--accent)] tabular-nums">
                {bookFacility.rateAmount > 0
                  ? formatJPY(
                      bookFacility.ratePeriod === "Hour"
                        ? bookFacility.rateAmount * 2
                        : bookFacility.rateAmount
                    )
                  : "Free"}
              </span>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Order Concierge Service or Food Dish */}
      <Modal
        open={Boolean(orderServiceTarget || orderFoodTarget)}
        onClose={() => {
          setOrderServiceTarget(null);
          setOrderFoodTarget(null);
        }}
        title={
          orderServiceTarget
            ? `Order ${orderServiceTarget.name}`
            : orderFoodTarget
              ? `Order ${orderFoodTarget.nameEn}`
              : "Place Order"
        }
        subtitle={`Deliver / schedule for Unit ${unit?.unitNumber ?? "108"} · ${building?.name ?? "Sunset Residences"}`}
        maxWidth="max-w-md"
        compactMobile
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setOrderServiceTarget(null);
                setOrderFoodTarget(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" disabled={submittingOrder} onClick={handleSubmitServiceOrder}>
              {submittingOrder ? "Submitting..." : "Place Order"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitServiceOrder} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Quantity">
              <Input
                type="number"
                min={1}
                max={20}
                value={orderQty}
                onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
              />
            </FieldLabel>
            <FieldLabel label="Total">
              <div className="flex h-11 items-center rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 text-sm font-bold text-[var(--accent)] tabular-nums">
                {formatJPY(
                  orderQty *
                    (orderServiceTarget?.amount ?? orderFoodTarget?.basePrice ?? 0)
                )}
              </div>
            </FieldLabel>
          </div>

          <FieldLabel label="Special Instructions (Optional)">
            <Textarea
              rows={3}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder={
                orderFoodTarget
                  ? "e.g., No nuts, leave at door around 19:00"
                  : "e.g., Preferred time slot or concierge instructions"
              }
            />
          </FieldLabel>
        </form>
      </Modal>

      {/* Modal: Report Maintenance Request with Real Photo Upload */}
      <Modal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        title="Report Maintenance Issue"
        subtitle={`Unit ${unit?.unitNumber ?? "108"} · ${building?.name ?? "Sunset Residences"}`}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReqModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={uploadingPhoto} onClick={handleSubmitRequest}>
              {uploadingPhoto ? "Uploading photo..." : "Submit Request"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4">
          <FieldLabel label="What needs attention?" required>
            <Input
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
              placeholder="e.g., Kitchen faucet dripping steadily"
            />
          </FieldLabel>

          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <Select
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value as MaintenanceRequest["category"])}
              >
                <option value="Plumbing">Plumbing</option>
                <option value="HVAC">HVAC</option>
                <option value="Electrical">Electrical</option>
                <option value="Appliance">Appliance</option>
                <option value="Structural">Structural</option>
                <option value="Other">Other</option>
              </Select>
            </FieldLabel>

            <FieldLabel label="Priority">
              <Select
                value={reqPriority}
                onChange={(e) => setReqPriority(e.target.value as MaintenanceRequest["priority"])}
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </FieldLabel>
          </div>

          {/* Real Cloud Photo Upload (Supabase Storage) */}
          <div>
            <div className="mb-1.5 text-xs font-medium text-[var(--fg-muted)]">
              Attach Photo (Optional · JPG/PNG/WebP up to 10 MB)
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePhotoUpload(file);
                e.target.value = "";
              }}
            />

            {reqPhotoUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 flex items-center gap-3">
                <img
                  src={reqPhotoUrl}
                  alt="Attached damage preview"
                  className="h-16 w-16 shrink-0 rounded-xl object-cover border border-[var(--border)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--fg)]">
                    {reqPhotoName || "Uploaded photo"}
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Uploaded to cloud storage
                  </div>
                </div>
                <MuiIconButton
                  aria-label="Remove attached photo"
                  size="small"
                  onClick={() => {
                    setReqPhotoUrl("");
                    setReqPhotoName("");
                  }}
                >
                  <X className="h-4 w-4" />
                </MuiIconButton>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-[72px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/50 px-4 py-3 text-center hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {uploadingPhoto ? (
                  <MuiCircularProgress size={20} />
                ) : (
                  <Camera className="h-5 w-5 text-[var(--accent)]" />
                )}
                <span className="text-xs font-semibold text-[var(--fg)]">
                  {uploadingPhoto ? "Uploading photo..." : "Take or choose a photo"}
                </span>
                <span className="text-[11px] text-[var(--fg-subtle)]">
                  Helps technicians inspect the issue before arriving
                </span>
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* Modal: Issue Visitor Pass */}
      <Modal
        open={passModalOpen}
        onClose={() => setPassModalOpen(false)}
        title="Issue Visitor Pass"
        subtitle="Your pass will be sent to Front Desk for approval."
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPassModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmitPass}>
              Request Pass
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitPass} className="space-y-4">
          <FieldLabel label="Visitor Full Name" required>
            <Input
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="e.g., Daiki Yamada"
            />
          </FieldLabel>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldLabel label="Phone Number">
              <Input
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                placeholder="+81 90-1234-5678"
              />
            </FieldLabel>

            <FieldLabel label="Purpose">
              <Select
                value={visitorPurpose}
                onChange={(e) => setVisitorPurpose(e.target.value as VisitorPass["purpose"])}
              >
                <option value="Personal Visit">Personal Visit</option>
                <option value="Family">Family</option>
                <option value="Delivery">Delivery</option>
                <option value="Contractor">Contractor</option>
              </Select>
            </FieldLabel>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldLabel label="Valid From">
              <Input value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Valid Until">
              <Input value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
            </FieldLabel>
          </div>
        </form>
      </Modal>

      {/* Compact Modal: QR Code Pass Preview */}
      <Modal
        open={Boolean(qrPass)}
        onClose={() => setQrPass(null)}
        title="Digital Lobby Pass"
        subtitle={qrPass ? `${qrPass.visitorName} · Unit ${qrPass.unitNumber}` : ""}
        maxWidth="max-w-sm"
        compactMobile
        footer={
          <>
            {qrPass && (
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(qrPass.code);
                  toast.success(`Copied pass code ${qrPass.code}`);
                }}
              >
                <Copy className="h-4 w-4" />
                Copy Code
              </Button>
            )}
            <Button variant="primary" onClick={() => setQrPass(null)}>
              Done
            </Button>
          </>
        }
      >
        {qrPass && (
          <div className="flex flex-col items-center text-center">
            <Badge tone={statusToTone(qrPass.status)}>{qrPass.status}</Badge>
            <div className="my-4 rounded-3xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <QrMatrixSvg code={qrPass.code} />
            </div>
            <div className="font-mono text-base font-bold tracking-wider text-[var(--fg)]">
              {qrPass.code}
            </div>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Valid {qrPass.validFrom} — {qrPass.validUntil}
            </p>
          </div>
        )}
      </Modal>

      {/* Compact Modal: Attached Photo Preview */}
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
