"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import MuiAvatar from "@mui/material/Avatar";
import MuiBadge from "@mui/material/Badge";
import MuiCircularProgress from "@mui/material/CircularProgress";
import MuiDialog from "@mui/material/Dialog";
import MuiDrawer from "@mui/material/Drawer";
import MuiIconButton from "@mui/material/IconButton";
import MuiTooltip from "@mui/material/Tooltip";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardCheck,
  ConciergeBell,
  DoorOpen,
  FileText,
  FolderOpen,
  Globe,
  KanbanSquare,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  UtensilsCrossed,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { M3Toaster } from "@/components/ui/m3-toaster";
import { useAppStore } from "@/lib/store";
import { getT } from "@/lib/i18n";
import { canAccessRoute, DEMO_ACCOUNTS, ROLE_META } from "@/lib/rbac";
import { cn, stripMarkdown } from "@/lib/utils";
import { Badge, Button } from "@/components/ui/primitives";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  featureFlag?: keyof ReturnType<typeof useAppStore>["settings"]["features"];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    locale,
    setLocale,
    selectedBuildingId,
    setSelectedBuildingId,
    currentUser,
    authLoading,
    dbSynced,
    realtimeConnected,
    login,
    logout,
    buildings,
    units,
    tenants,
    tasks,
    chats,
    invoices,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    markThreadNotificationsRead,
    settings,
    commandOpen,
    setCommandOpen,
  } = useAppStore();

  const t = getT(locale);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"building" | "chat" | "notif" | "profile" | null>(null);
  const [buildingSearch, setBuildingSearch] = useState("");
  const [cmdQuery, setCmdQuery] = useState("");
  const [switchingRole, setSwitchingRole] = useState(false);

  const isAuthPage = pathname === "/signin";
  const isResidentPortal = pathname === "/resident" || pathname.startsWith("/resident/");
  const isPublicShowcase = pathname === "/case-study" || pathname.startsWith("/case-study/");

  // Auto-close mobile drawer & popovers on route change
  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  // Dismiss any open header popover on Escape
  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu]);

  // Redirect unauthenticated users to /signin, TENANT users to /resident, and root / to role home
  useEffect(() => {
    if (authLoading || isAuthPage || isPublicShowcase) return;
    if (!currentUser) {
      router.replace("/signin");
      return;
    }
    if (pathname === "/") {
      router.replace(ROLE_META[currentUser.role].homePath);
      return;
    }
    if (currentUser.role === "TENANT" && !isResidentPortal) {
      router.replace("/resident");
    }
  }, [authLoading, currentUser, isAuthPage, isPublicShowcase, isResidentPortal, pathname, router]);

  const unreadNotifs = notifications.filter((n) => !n.read);
  const unreadChatNotifs = unreadNotifs.filter((n) => n.type === "chat");
  const threadUnreadSum = chats.reduce((sum, c) => sum + c.unreadCount, 0);
  const unreadChatCount = Math.max(unreadChatNotifs.length, threadUnreadSum);
  const overdueInvoices = invoices.filter((i) => i.status === "Overdue").length;
  const roleCanSeeInvoices = currentUser ? canAccessRoute(currentUser.role, "/invoices") : false;
  const notifCount = unreadNotifs.length + (roleCanSeeInvoices ? overdueInvoices : 0);

  const userRole = currentUser?.role ?? "SUPER_ADMIN";
  const isBuildingLocked = Boolean(currentUser?.assignedBuildingId);

  const navGroups: { id: string; title: string; items: NavItem[] }[] = useMemo(
    () => [
      {
        id: "overview",
        title: t.groups.overview,
        items: [
          { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
          { href: "/reports", label: t.nav.reports, icon: BarChart3 },
        ],
      },
      {
        id: "property",
        title: t.groups.property,
        items: [
          { href: "/buildings", label: t.nav.buildings, icon: Building2 },
          { href: "/units", label: t.nav.units, icon: DoorOpen },
          { href: "/tenants", label: t.nav.tenants, icon: Users },
          { href: "/visitor-passes", label: t.nav.visitorPasses, icon: ShieldCheck, featureFlag: "visitorPasses" },
          { href: "/leases", label: t.nav.leases, icon: FileText },
        ],
      },
      {
        id: "operations",
        title: t.groups.operations,
        items: [
          { href: "/tasks", label: t.nav.tasks, icon: KanbanSquare },
          { href: "/maintenance", label: t.nav.maintenance, icon: Wrench, featureFlag: "maintenanceRequests" },
          { href: "/service-requests", label: t.nav.serviceRequests, icon: ClipboardCheck },
        ],
      },
      {
        id: "amenities",
        title: t.groups.amenities,
        items: [
          { href: "/facilities", label: t.nav.facilities, icon: CalendarClock },
          { href: "/services", label: t.nav.services, icon: ConciergeBell },
          { href: "/food-service", label: t.nav.foodService, icon: UtensilsCrossed, featureFlag: "foodService" },
        ],
      },
      {
        id: "communications",
        title: t.groups.communications,
        items: [
          {
            href: "/communications",
            label: t.nav.communications,
            icon: MessageSquare,
            badge: unreadChatCount > 0 ? unreadChatCount : undefined,
          },
        ],
      },
      {
        id: "finance",
        title: t.groups.finance,
        items: [
          {
            href: "/invoices",
            label: t.nav.invoices,
            icon: Receipt,
            badge: overdueInvoices > 0 ? overdueInvoices : undefined,
          },
          { href: "/file-library", label: t.nav.fileLibrary, icon: FolderOpen },
        ],
      },
      {
        id: "system",
        title: t.groups.system,
        items: [
          { href: "/ai", label: t.nav.ai, icon: Bot },
          { href: "/settings", label: t.nav.settings, icon: Settings },
        ],
      },
    ],
    [t, unreadChatCount, overdueInvoices]
  );

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const pages = navGroups
      .flatMap((g) => g.items)
      .filter(
        (i) =>
          canAccessRoute(userRole, i.href) &&
          (!i.featureFlag || settings.features[i.featureFlag])
      );
    const matchedPages = pages
      .filter((p) => !q || p.label.toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({ type: "Page", title: p.label, sub: p.href, href: p.href }));

    const matchedTenants =
      q && canAccessRoute(userRole, "/tenants")
        ? tenants
            .filter((tn) => tn.name.toLowerCase().includes(q) || tn.email.toLowerCase().includes(q))
            .slice(0, 4)
            .map((tn) => ({ type: "Tenant", title: tn.name, sub: tn.email, href: `/tenants/${tn.id}` }))
        : [];

    const matchedUnits =
      q && canAccessRoute(userRole, "/units")
        ? units
            .filter(
              (u) =>
                u.unitNumber.toLowerCase().includes(q) ||
                (u.displayName ?? "").toLowerCase().includes(q)
            )
            .slice(0, 4)
            .map((u) => ({
              type: "Unit",
              title: `Unit ${u.unitNumber}`,
              sub: `${u.designation} · ${u.status}`,
              href: `/units/${u.id}`,
            }))
        : [];

    const matchedTasks =
      q && canAccessRoute(userRole, "/tasks")
        ? tasks
            .filter((tk) => tk.title.toLowerCase().includes(q) || tk.code.toLowerCase().includes(q))
            .slice(0, 4)
            .map((tk) => ({ type: "Task", title: `${tk.code} · ${tk.title}`, sub: tk.status, href: `/tasks` }))
        : [];

    return [...matchedPages, ...matchedTenants, ...matchedUnits, ...matchedTasks];
  }, [cmdQuery, navGroups, userRole, tenants, units, tasks, settings.features]);

  // Dedicated layouts for Sign-In, Resident Portal, and Public Portfolio Case Study
  if (isAuthPage || isResidentPortal || isPublicShowcase) {
    return (
      <>
        {children}
        <M3Toaster theme={theme} />
      </>
    );
  }

  // Loading or redirecting guard for admin routes (never render blank shell on "/")
  if (authLoading || !currentUser || currentUser.role === "TENANT" || pathname === "/") {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--fg)]">
        <MuiCircularProgress size={32} />
        <p className="text-sm font-medium text-[var(--fg-muted)]">
          Loading Sora workspace...
        </p>
        <M3Toaster theme={theme} />
      </div>
    );
  }

  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId);
  const filteredBuildings = buildings.filter(
    (b) =>
      b.name.toLowerCase().includes(buildingSearch.toLowerCase()) ||
      b.city.toLowerCase().includes(buildingSearch.toLowerCase())
  );

  const routeAllowed = canAccessRoute(currentUser.role, pathname);
  const roleMeta = ROLE_META[currentUser.role];

  const handleQuickSwitch = async (email: string, password: string) => {
    setSwitchingRole(true);
    const res = await login(email, password);
    setSwitchingRole(false);
    setOpenMenu(null);
    if (res.ok && res.user) {
      toast.success(`Switched to ${res.user.name} (${ROLE_META[res.user.role].label})`);
      router.push(ROLE_META[res.user.role].homePath);
    } else {
      toast.error(res.error ?? "Failed to switch account");
    }
  };

  const handleSignOut = async () => {
    setOpenMenu(null);
    await logout();
    toast.success("Signed out");
    router.push("/signin");
  };

  const renderDrawerContent = (isMobile = false) => {
    const isRail = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--bg)]">
        {/* Brand Header (64px M3) */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center",
            isRail ? "justify-center px-0" : "justify-between px-4"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            {!isMobile && (
              <MuiTooltip title={collapsed ? "Expand navigation" : "Collapse to rail"} placement="right">
                <MuiIconButton
                  aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
                  onClick={() => setCollapsed((c) => !c)}
                  sx={{ width: 40, height: 40 }}
                >
                  {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
                </MuiIconButton>
              </MuiTooltip>
            )}
            {!isRail && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 min-w-0"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm shadow-xs">
                  S
                </div>
                <span className="truncate text-[15px] font-semibold tracking-tight text-[var(--fg)]">
                  SORA
                </span>
              </Link>
            )}
          </div>
          {isMobile && (
            <MuiIconButton aria-label="Close navigation" size="small" onClick={() => setMobileOpen(false)}>
              <X className="h-5 w-5" />
            </MuiIconButton>
          )}
        </div>

        {/* M3 Navigation Drawer Pill Items (RBAC Filtered) */}
        <nav className="flex-1 overflow-y-auto px-3 pb-8 space-y-5">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(
              (i) =>
                canAccessRoute(currentUser.role, i.href) &&
                (!i.featureFlag || settings.features[i.featureFlag])
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.id} className="space-y-1">
                {!isRail && (
                  <div className="px-4 pb-1 text-xs font-semibold tracking-wide text-[var(--fg-subtle)]">
                    {group.title}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
                  const Icon = item.icon;
                  const linkEl = (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "group flex items-center justify-between gap-3 rounded-full transition-colors",
                        isRail ? "h-11 w-12 mx-auto justify-center px-0" : "h-11 px-4",
                        active
                          ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                          : "text-[var(--fg-muted)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="h-[19px] w-[19px] shrink-0" />
                        {!isRail && <span className="truncate text-sm">{item.label}</span>}
                      </div>
                      {!isRail && item.badge !== undefined && (
                        <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--accent-fg)]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                  return isRail ? (
                    <MuiTooltip key={item.href} title={item.label} placement="right">
                      {linkEl}
                    </MuiTooltip>
                  ) : (
                    linkEl
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        {!isRail && (
          <div className="space-y-2 border-t border-[var(--border)] p-3">
            {isMobile && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-2 text-xs font-medium text-[var(--fg)] cursor-pointer"
                >
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  {theme === "dark" ? "Light Mode" : "Dark Mode"}
                </button>
                <button
                  type="button"
                  onClick={() => setLocale(locale === "en" ? "ja" : "en")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-2 text-xs font-medium text-[var(--fg)] cursor-pointer"
                >
                  <Globe className="h-4 w-4" />
                  {locale === "en" ? "English" : "日本語"}
                </button>
              </div>
            )}
            <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-medium text-[var(--fg-muted)]">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    dbSynced ? "bg-emerald-600 dark:bg-emerald-400" : "bg-amber-500"
                  )}
                />
                {dbSynced ? "Live Synced" : "Syncing..."}
              </span>
              <span className="text-xs font-semibold text-[var(--fg-subtle)]">
                {roleMeta.shortLabel}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const mobileBottomNav =
    currentUser.role === "OPS_STAFF"
      ? [
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/visitor-passes", label: "Passes", icon: ShieldCheck },
          { href: "/tasks", label: "Tasks", icon: KanbanSquare },
          { href: "/communications", label: "Chat", icon: MessageSquare, badge: unreadChatCount },
        ]
      : [
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/buildings", label: "Buildings", icon: Building2 },
          { href: "/tasks", label: "Tasks", icon: KanbanSquare },
          { href: "/communications", label: "Chat", icon: MessageSquare, badge: unreadChatCount },
        ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
      {/* Desktop M3 Navigation Drawer / Rail */}
      <aside
        className={cn(
          "hidden lg:flex shrink-0 flex-col transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-[272px]"
        )}
      >
        {renderDrawerContent(false)}
      </aside>

      {/* Mobile M3 Modal Drawer */}
      <MuiDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ zIndex: 1300 }}
        slotProps={{
          paper: {
            sx: {
              width: "min(300px, 85vw)",
              borderTopRightRadius: 24,
              borderBottomRightRadius: 24,
              bgcolor: "var(--bg)",
              overflow: "hidden",
            },
          },
        }}
      >
        {renderDrawerContent(true)}
      </MuiDrawer>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* M3 Top App Bar (64px) */}
        <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-2 bg-[var(--bg)] px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <MuiIconButton
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="lg:!hidden shrink-0"
              sx={{ width: 44, height: 44 }}
            >
              <Menu className="h-5 w-5" />
            </MuiIconButton>

            {collapsed && (
              <Link href="/dashboard" className="hidden lg:flex items-center gap-2.5 mr-1 shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm">
                  S
                </div>
                <span className="text-[15px] font-semibold tracking-tight text-[var(--fg)]">
                  SORA
                </span>
              </Link>
            )}

            {/* Desktop Pill Global Search Bar (⌘K) */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex h-11 w-full max-w-md items-center justify-between rounded-full bg-[var(--surface-subtle)] px-4 text-sm text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 truncate">
                <Search className="h-4 w-4 shrink-0 text-[var(--fg-subtle)]" />
                <span className="truncate">{t.searchEverything}</span>
              </span>
              <kbd className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 font-mono text-xs text-[var(--fg-subtle)] border border-[var(--border)]">
                ⌘K
              </kbd>
            </button>

            {/* Building Context Switcher (Locked for Building Manager / Ops Staff) */}
            <div className="relative min-w-0">
              {isBuildingLocked ? (
                <div className="inline-flex h-11 sm:h-10 max-w-full items-center gap-1.5 sm:gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 sm:px-4 text-xs sm:text-sm font-medium text-[var(--fg)]">
                  <Building2 className="h-4 w-4 text-[var(--accent)] shrink-0" />
                  <span className="max-w-[120px] sm:max-w-[190px] truncate">
                    {activeBuilding?.name ?? "Assigned Building"}
                  </span>
                  <Lock className="h-3.5 w-3.5 text-[var(--fg-subtle)] shrink-0" />
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === "building" ? null : "building")}
                    className="inline-flex h-11 sm:h-10 max-w-full items-center gap-1.5 sm:gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 text-xs sm:text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <Building2 className="h-4 w-4 text-[var(--accent)] shrink-0" />
                    <span className="max-w-[105px] sm:max-w-[190px] truncate">
                      {activeBuilding ? activeBuilding.name : t.allBuildings}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--fg-subtle)] shrink-0" />
                  </button>

                  {openMenu === "building" && (
                    <>
                      <div className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent" onClick={() => setOpenMenu(null)} />
                      <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-xl">
                        <div className="relative mb-2">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                          <input
                            value={buildingSearch}
                            onChange={(e) => setBuildingSearch(e.target.value)}
                            placeholder="Search buildings..."
                            className="h-10 w-full rounded-full bg-[var(--surface-subtle)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBuildingId("all");
                            setOpenMenu(null);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm hover:bg-[var(--surface-subtle)] cursor-pointer",
                            selectedBuildingId === "all" && "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                          )}
                        >
                          <span>{t.allBuildings} ({buildings.length})</span>
                          {selectedBuildingId === "all" && <Check className="h-4 w-4" />}
                        </button>
                        <div className="my-1.5 h-px bg-[var(--border)]" />
                        {filteredBuildings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setSelectedBuildingId(b.id);
                              setOpenMenu(null);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left hover:bg-[var(--surface-subtle)] cursor-pointer",
                              selectedBuildingId === b.id && "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium">{b.name}</div>
                              <div className="truncate text-xs text-[var(--fg-subtle)]">
                                {b.address}, {b.city}
                              </div>
                            </div>
                            {selectedBuildingId === b.id && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {realtimeConnected && (
              <MuiTooltip title="Supabase Realtime sync active — updates appear live without refresh">
                <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mr-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </MuiTooltip>
            )}
            <MuiTooltip title="Search everything (⌘K)">
              <MuiIconButton
                aria-label="Global search"
                onClick={() => setCommandOpen(true)}
                className="md:!hidden"
                sx={{ width: 44, height: 44 }}
              >
                <Search className="h-5 w-5" />
              </MuiIconButton>
            </MuiTooltip>

            <MuiTooltip title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}>
              <MuiIconButton
                aria-label="Toggle Light/Dark theme"
                onClick={toggleTheme}
                className="!hidden sm:!inline-flex"
              >
                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </MuiIconButton>
            </MuiTooltip>

            <MuiTooltip title="Switch Language (EN / 日本語)">
              <button
                type="button"
                onClick={() => setLocale(locale === "en" ? "ja" : "en")}
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
              >
                <Globe className="h-4 w-4" />
                <span>{locale === "en" ? "EN" : "日本語"}</span>
              </button>
            </MuiTooltip>

            {/* Chat Popover */}
            <div className="relative">
              <MuiTooltip title="Resident Chats">
                <MuiIconButton
                  aria-label="Resident chats"
                  onClick={() => setOpenMenu(openMenu === "chat" ? null : "chat")}
                  sx={{ width: 44, height: 44 }}
                >
                  <MuiBadge badgeContent={unreadChatCount} color="primary">
                    <MessageSquare className="h-5 w-5" />
                  </MuiBadge>
                </MuiIconButton>
              </MuiTooltip>
              {openMenu === "chat" && (
                <>
                  <div className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent" onClick={() => setOpenMenu(null)} />
                  <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                      <span className="text-sm font-semibold">Recent Chats</span>
                      <Link
                        href="/communications"
                        onClick={() => setOpenMenu(null)}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Open inbox
                      </Link>
                    </div>
                    <div className="divide-y divide-[var(--border)] max-h-80 overflow-y-auto">
                      {chats.map((c) => {
                        const last = c.messages[c.messages.length - 1];
                        const hasUnread =
                          c.unreadCount > 0 ||
                          unreadChatNotifs.some((n) => n.threadId === c.id);
                        return (
                          <Link
                            key={c.id}
                            href="/communications"
                            onClick={() => {
                              void markThreadNotificationsRead(c.id);
                              setOpenMenu(null);
                            }}
                            className={cn(
                              "block px-4 py-3 hover:bg-[var(--surface-subtle)]",
                              hasUnread && "bg-[var(--accent-soft)]/35"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] truncate">
                                {hasUnread && (
                                  <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                                )}
                                <span className="truncate">
                                  {c.tenantName} · Unit {c.unitNumber}
                                </span>
                              </span>
                              <span className="text-xs text-[var(--fg-subtle)] shrink-0">
                                {c.updatedAt}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs text-[var(--fg-muted)]">
                              {stripMarkdown(last?.text ?? "")}
                            </p>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Notifications Popover */}
            <div className="relative">
              <MuiTooltip title="Alerts & Notifications">
                <MuiIconButton
                  aria-label="Notifications"
                  onClick={() => setOpenMenu(openMenu === "notif" ? null : "notif")}
                  sx={{ width: 44, height: 44 }}
                >
                  <MuiBadge badgeContent={notifCount} color="error">
                    <Bell className="h-5 w-5" />
                  </MuiBadge>
                </MuiIconButton>
              </MuiTooltip>
              {openMenu === "notif" && (
                <>
                  <div className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent" onClick={() => setOpenMenu(null)} />
                  <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                      <span className="text-sm font-semibold">
                        Notifications {notifCount > 0 ? `(${notifCount})` : ""}
                      </span>
                      {unreadNotifs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllNotificationsRead()}
                          className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-[var(--border)] max-h-96 overflow-y-auto">
                      {notifications.map((n) => {
                        const badgeLabel =
                          n.type === "chat"
                            ? "Chat"
                            : n.type === "maintenance"
                              ? "Maint"
                              : n.type === "pass"
                                ? "Pass"
                                : n.type === "booking"
                                  ? "Book"
                                  : n.type === "service"
                                    ? "Order"
                                    : "Alert";
                        const badgeTone =
                          n.type === "chat"
                            ? "accent"
                            : n.type === "maintenance"
                              ? "warning"
                              : n.type === "booking" || n.type === "service"
                                ? "info"
                                : "neutral";
                        return (
                          <Link
                            key={n.id}
                            href={n.href}
                            onClick={() => {
                              if (!n.read) void markNotificationRead(n.id);
                              setOpenMenu(null);
                            }}
                            className={cn(
                              "flex items-start gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)] transition-colors",
                              !n.read && "bg-[var(--accent-soft)]/35"
                            )}
                          >
                            <Badge tone={badgeTone} className="mt-0.5 shrink-0">
                              {badgeLabel}
                            </Badge>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                {!n.read && (
                                  <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                                )}
                                <div className="truncate text-sm font-medium text-[var(--fg)]">
                                  {n.title}
                                </div>
                              </div>
                              <div className="mt-0.5 line-clamp-2 text-xs text-[var(--fg-muted)]">
                                {stripMarkdown(n.body)}
                              </div>
                            </div>
                          </Link>
                        );
                      })}

                      {overdueInvoices > 0 && roleCanSeeInvoices && (
                        <Link
                          href="/invoices"
                          onClick={() => setOpenMenu(null)}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)]"
                        >
                          <Badge tone="danger" className="mt-0.5 shrink-0">Due</Badge>
                          <div className="min-w-0">
                            <div className="text-sm font-medium">{overdueInvoices} Overdue Invoice</div>
                            <div className="text-xs text-[var(--fg-muted)]">
                              Follow up on outstanding balance in Invoices.
                            </div>
                          </div>
                        </Link>
                      )}

                      {notifications.length === 0 && !(overdueInvoices > 0 && roleCanSeeInvoices) && (
                        <div className="px-4 py-8 text-center text-xs text-[var(--fg-muted)]">
                          All caught up — no new notifications.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Account Avatar + Quick Role Switcher */}
            <div className="relative ml-0.5">
              <MuiIconButton
                aria-label="Account menu"
                onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
                sx={{ p: 0.5 }}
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
              {openMenu === "profile" && (
                <>
                  <div className="fixed inset-0 z-30 bg-black/20 sm:bg-transparent" onClick={() => setOpenMenu(null)} />
                  <div className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl">
                    <div className="rounded-2xl bg-[var(--surface-subtle)] p-3.5">
                      <div className="text-sm font-semibold text-[var(--fg)]">{currentUser.name}</div>
                      <div className="text-xs text-[var(--fg-muted)]">{currentUser.email}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--fg-subtle)]">
                        {currentUser.role === "SUPER_ADMIN"
                          ? `All ${buildings.length} buildings · Full access & System Settings`
                          : roleMeta.scopeSummary}
                      </p>
                    </div>

                    {/* Quick Switch Demo Role (for easy UX testing across all 4 roles) */}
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
                                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer text-left truncate",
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

                    <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-2">
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="flex sm:hidden w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        {theme === "dark" ? <Sun className="h-4 w-4 text-[var(--fg-subtle)]" /> : <Moon className="h-4 w-4 text-[var(--fg-subtle)]" />}
                        {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLocale(locale === "en" ? "ja" : "en")}
                        className="flex sm:hidden w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        <Globe className="h-4 w-4 text-[var(--fg-subtle)]" />
                        Language: {locale === "en" ? "English" : "日本語"}
                      </button>
                      {canAccessRoute(currentUser.role, "/settings") && (
                        <Link
                          href="/settings"
                          onClick={() => setOpenMenu(null)}
                          className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm text-[var(--fg)] hover:bg-[var(--surface-subtle)]"
                        >
                          <Settings className="h-4 w-4 text-[var(--fg-subtle)]" />
                          System Settings
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm text-[#B3261E] dark:text-[#F2B8B5] hover:bg-rose-500/10 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        {t.common.signOut}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 overflow-y-auto px-3.5 pb-24 pt-2 sm:px-7 lg:pb-8">
          {routeAllowed ? (
            children
          ) : (
            <div className="mx-auto mt-12 max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-[#B3261E] dark:text-[#F2B8B5]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--fg)]">Access Restricted</h2>
              <p className="mt-2 text-sm text-[var(--fg-muted)]">
                Your current role (<span className="font-medium text-[var(--fg)]">{roleMeta.label}</span>) does not have permission to view <code className="text-xs">{pathname}</code>.
              </p>
              <div className="mt-6 flex justify-center gap-2">
                <Button variant="primary" onClick={() => router.push("/dashboard")}>
                  Back to Dashboard
                </Button>
              </div>
            </div>
          )}
        </main>

        {/* Material Design 3 Bottom Navigation Bar (Mobile / Tablet < lg) */}
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed inset-x-0 bottom-0 z-20 flex h-[68px] items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 backdrop-blur-md lg:hidden"
        >
          {mobileBottomNav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-1 flex-col items-center justify-center gap-1 py-1"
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
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-fg)]">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-none",
                    active ? "font-semibold text-[var(--fg)]" : "font-medium text-[var(--fg-muted)]"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-1 py-1 cursor-pointer"
          >
            <span className="flex h-8 w-14 items-center justify-center rounded-full text-[var(--fg-muted)]">
              <MoreHorizontal className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium leading-none text-[var(--fg-muted)]">
              More
            </span>
          </button>
        </nav>
      </div>

      {/* M3 Global Command Search Dialog (⌘K) */}
      <MuiDialog
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: {
              borderRadius: "28px",
              bgcolor: "background.paper",
              backgroundImage: "none",
              opacity: 1,
              m: 2,
            },
          },
        }}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <Search className="h-5 w-5 text-[var(--accent)] shrink-0" />
          <input
            autoFocus
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            placeholder="Jump to module, unit, tenant, or task..."
            className="w-full bg-transparent text-base text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none"
          />
          <MuiIconButton size="small" aria-label="Close search" onClick={() => setCommandOpen(false)}>
            <X className="h-4 w-4" />
          </MuiIconButton>
        </div>
        <div className="max-h-96 overflow-y-auto p-2.5">
          {cmdResults.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--fg-subtle)]">
              No results for &ldquo;{cmdQuery}&rdquo;
            </div>
          ) : (
            cmdResults.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  router.push(r.href);
                  setCommandOpen(false);
                  setCmdQuery("");
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[var(--fg)]">{r.title}</div>
                  <div className="truncate text-xs text-[var(--fg-subtle)]">{r.sub}</div>
                </div>
                <Badge tone="neutral">{r.type}</Badge>
              </button>
            ))
          )}
        </div>
      </MuiDialog>

      <M3Toaster theme={theme} />
    </div>
  );
}
