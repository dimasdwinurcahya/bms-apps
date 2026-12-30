"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { toast } from "sonner";
import { createM3Theme } from "./m3-theme";
import {
  AnnouncementItem,
  Building,
  CatalogService,
  ChatThread,
  Facility,
  FacilityBooking,
  FaqItem,
  FoodMenuItem,
  INITIAL_SETTINGS,
  Inspection,
  InspectionTemplate,
  InvoiceItem,
  LeaseAgreement,
  LeaseTemplate,
  LibraryFile,
  MaintenanceRequest,
  MaintenanceSchedule,
  NewsArticle,
  PartInventoryItem,
  ServiceRequestItem,
  SurveyItem,
  SystemSettingsState,
  TaskItem,
  Tenant,
  Unit,
  UserNotification,
  VisitorPass,
  WorkOrder,
} from "./mock-data";
import { Locale } from "./i18n";
import { AuthUser } from "./rbac";
import { broadcastSyncEvent, subscribeRealtimeSync } from "./supabase-client";

export type ThemeMode = "light" | "dark";

interface LoginResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

interface AppStore {
  theme: ThemeMode;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  selectedBuildingId: string; // "all" or Building.id
  setSelectedBuildingId: (id: string) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;

  // Auth & Sync
  currentUser: AuthUser | null;
  authLoading: boolean;
  dbSynced: boolean;
  realtimeConnected: boolean;
  refreshData: (options?: { force?: boolean }) => Promise<void>;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;

  // Entities
  buildings: Building[];
  addBuilding: (b: Omit<Building, "id">) => Promise<boolean>;
  updateBuilding: (b: Building) => Promise<boolean>;

  units: Unit[];
  addUnit: (u: Omit<Unit, "id">) => Promise<boolean>;
  updateUnit: (u: Unit) => Promise<boolean>;

  tenants: Tenant[];
  addTenant: (t: Omit<Tenant, "id">) => Promise<boolean>;
  updateTenant: (t: Tenant) => Promise<boolean>;

  visitorPasses: VisitorPass[];
  addVisitorPass: (v: Omit<VisitorPass, "id" | "code">) => Promise<boolean>;
  updateVisitorPassStatus: (id: string, status: VisitorPass["status"]) => Promise<boolean>;

  leaseTemplates: LeaseTemplate[];
  addLeaseTemplate: (lt: Omit<LeaseTemplate, "id">) => Promise<boolean>;

  leaseAgreements: LeaseAgreement[];
  addLeaseAgreement: (la: Omit<LeaseAgreement, "id" | "leaseNumber">) => Promise<boolean>;
  updateLeaseStatus: (id: string, status: LeaseAgreement["status"]) => Promise<boolean>;

  tasks: TaskItem[];
  addTask: (t: Omit<TaskItem, "id" | "code">) => Promise<boolean>;
  updateTaskStatus: (id: string, status: TaskItem["status"]) => Promise<boolean>;

  maintenanceRequests: MaintenanceRequest[];
  addMaintenanceRequest: (r: Omit<MaintenanceRequest, "id" | "code" | "createdAt">) => Promise<boolean>;
  convertRequestToWorkOrder: (requestId: string) => Promise<boolean>;

  workOrders: WorkOrder[];
  addWorkOrder: (w: Omit<WorkOrder, "id" | "code">) => Promise<boolean>;
  updateWorkOrderStatus: (id: string, status: WorkOrder["status"]) => Promise<boolean>;

  schedules: MaintenanceSchedule[];
  addSchedule: (s: Omit<MaintenanceSchedule, "id">) => Promise<boolean>;

  inspections: Inspection[];
  addInspection: (i: Omit<Inspection, "id">) => Promise<boolean>;

  inspectionTemplates: InspectionTemplate[];
  addInspectionTemplate: (it: Omit<InspectionTemplate, "id">) => Promise<boolean>;

  parts: PartInventoryItem[];
  addPart: (p: Omit<PartInventoryItem, "id">) => Promise<boolean>;

  facilities: Facility[];
  addFacility: (f: Omit<Facility, "id">) => Promise<boolean>;
  updateFacility: (f: Facility) => Promise<boolean>;

  bookings: FacilityBooking[];
  addBooking: (b: Omit<FacilityBooking, "id">) => Promise<boolean>;
  updateBookingStatus: (id: string, status: FacilityBooking["status"]) => Promise<boolean>;

  services: CatalogService[];
  addService: (s: Omit<CatalogService, "id">) => Promise<boolean>;
  updateService: (s: CatalogService) => Promise<boolean>;

  serviceRequests: ServiceRequestItem[];
  addServiceRequest: (r: Omit<ServiceRequestItem, "id" | "code" | "createdAt">) => Promise<boolean>;
  updateServiceRequestStatus: (id: string, status: ServiceRequestItem["status"]) => Promise<boolean>;

  foodItems: FoodMenuItem[];
  addFoodItem: (f: Omit<FoodMenuItem, "id">) => Promise<boolean>;
  updateFoodItem: (f: FoodMenuItem) => Promise<boolean>;

  announcements: AnnouncementItem[];
  addAnnouncement: (a: Omit<AnnouncementItem, "id" | "createdAt">) => Promise<boolean>;

  chats: ChatThread[];
  sendChatMessage: (threadId: string | undefined, text: string) => Promise<boolean>;
  updateChatStatus: (threadId: string, status: ChatThread["status"]) => Promise<boolean>;

  faqs: FaqItem[];
  addFaq: (f: Omit<FaqItem, "id">) => Promise<boolean>;

  surveys: SurveyItem[];
  addSurvey: (s: Omit<SurveyItem, "id" | "responsesCount">) => Promise<boolean>;

  news: NewsArticle[];
  addNews: (n: Omit<NewsArticle, "id" | "createdAt">) => Promise<boolean>;

  invoices: InvoiceItem[];
  addInvoice: (inv: Omit<InvoiceItem, "id" | "invoiceNumber">) => Promise<boolean>;
  updateInvoiceStatus: (id: string, status: InvoiceItem["status"]) => Promise<boolean>;

  files: LibraryFile[];
  addFile: (f: Omit<LibraryFile, "id" | "uploadedAt">) => Promise<boolean>;
  deleteFiles: (ids: string[]) => Promise<boolean>;

  settings: SystemSettingsState;
  updateSettings: (next: SystemSettingsState) => Promise<boolean>;

  notifications: UserNotification[];
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markThreadNotificationsRead: (threadId: string) => Promise<void>;

  // Helpers
  getBuildingName: (id: string) => string;
  filterByBuilding: <T extends { buildingId: string }>(items: T[]) => T[];
}

const AppContext = createContext<AppStore | null>(null);

function uidSuffix() {
  return `${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const muiTheme = useMemo(() => createM3Theme(theme), [theme]);
  const [locale, setLocale] = useState<Locale>("en");
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>("all");
  const [commandOpen, setCommandOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbSynced, setDbSynced] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  // Deduplicate concurrent /api/bootstrap requests and throttle passive refreshes
  const bootstrapInFlightRef = useRef<Promise<void> | null>(null);
  const lastBootstrapAtRef = useRef<number>(0);
  const didInitRef = useRef<boolean>(false);
  const realtimeConnectedRef = useRef<boolean>(false);
  const authEpochRef = useRef<number>(0);

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [visitorPasses, setVisitorPasses] = useState<VisitorPass[]>([]);
  const [leaseTemplates, setLeaseTemplates] = useState<LeaseTemplate[]>([]);
  const [leaseAgreements, setLeaseAgreements] = useState<LeaseAgreement[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRequest[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [inspectionTemplates, setInspectionTemplates] = useState<InspectionTemplate[]>([]);
  const [parts, setParts] = useState<PartInventoryItem[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [bookings, setBookings] = useState<FacilityBooking[]>([]);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestItem[]>([]);
  const [foodItems, setFoodItems] = useState<FoodMenuItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [surveys, setSurveys] = useState<SurveyItem[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [files, setFiles] = useState<LibraryFile[]>([]);
  const [settings, setSettings] = useState<SystemSettingsState>(INITIAL_SETTINGS);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  const clearEntities = useCallback(() => {
    setBuildings([]);
    setUnits([]);
    setTenants([]);
    setVisitorPasses([]);
    setLeaseTemplates([]);
    setLeaseAgreements([]);
    setTasks([]);
    setMaintenanceRequests([]);
    setWorkOrders([]);
    setSchedules([]);
    setInspections([]);
    setInspectionTemplates([]);
    setParts([]);
    setFacilities([]);
    setBookings([]);
    setServices([]);
    setServiceRequests([]);
    setFoodItems([]);
    setAnnouncements([]);
    setChats([]);
    setFaqs([]);
    setSurveys([]);
    setNews([]);
    setInvoices([]);
    setFiles([]);
    setSettings(INITIAL_SETTINGS);
    setNotifications([]);
  }, []);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const applyBootstrapPayload = useCallback((user: AuthUser, d: any) => {
    setCurrentUser((prev) =>
      prev &&
      prev.id === user.id &&
      prev.role === user.role &&
      prev.assignedBuildingId === user.assignedBuildingId &&
      prev.tenantId === user.tenantId
        ? prev
        : user
    );
    if (user.assignedBuildingId) {
      setSelectedBuildingId(user.assignedBuildingId);
    }

    if (d) {
      setBuildings(d.buildings ?? []);
      setUnits(d.units ?? []);
      setTenants(d.tenants ?? []);
      setVisitorPasses(d.visitorPasses ?? []);
      setLeaseTemplates(d.leaseTemplates ?? []);
      setLeaseAgreements(d.leaseAgreements ?? []);
      setTasks(d.tasks ?? []);
      setMaintenanceRequests(d.maintenanceRequests ?? []);
      setWorkOrders(d.workOrders ?? []);
      setSchedules(d.schedules ?? []);
      setInspections(d.inspections ?? []);
      setInspectionTemplates(d.inspectionTemplates ?? []);
      setParts(d.parts ?? []);
      setFacilities(d.facilities ?? []);
      setBookings(d.bookings ?? []);
      setServices(d.services ?? []);
      setServiceRequests(d.serviceRequests ?? []);
      setFoodItems(d.foodItems ?? []);
      setAnnouncements(d.announcements ?? []);
      setChats(d.chats ?? []);
      setFaqs(d.faqs ?? []);
      setSurveys(d.surveys ?? []);
      setNews(d.news ?? []);
      setInvoices(d.invoices ?? []);
      setFiles(d.files ?? []);
      setSettings(d.settings ?? INITIAL_SETTINGS);
      setNotifications(d.notifications ?? []);
    }
    lastBootstrapAtRef.current = Date.now();
    setDbSynced(true);
    setAuthLoading(false);
  }, []);
  /* eslint-enable @typescript-eslint/no-explicit-any */

  const refreshData = useCallback(
    async (options?: { force?: boolean }) => {
      const force = options?.force ?? false;

      // Return the existing in-flight request if one is already running (prevents 5x concurrent storms!)
      if (bootstrapInFlightRef.current) {
        return bootstrapInFlightRef.current;
      }

      // Skip passive background refreshes within 4 seconds of a fresh bootstrap
      if (!force && Date.now() - lastBootstrapAtRef.current < 4000) {
        return;
      }

      const epoch = authEpochRef.current;
      const run = (async () => {
        try {
          const res = await fetch("/api/bootstrap", { cache: "no-store" });
          // Ignore stale responses if login/logout happened while this request was in flight
          if (epoch !== authEpochRef.current) return;

          if (!res.ok) {
            setAuthLoading(false);
            return;
          }
          const payload = await res.json();
          if (epoch !== authEpochRef.current) return;

          if (!payload.authenticated || !payload.user) {
            setCurrentUser(null);
            setDbSynced(false);
            clearEntities();
            lastBootstrapAtRef.current = Date.now();
            setAuthLoading(false);
            return;
          }

          applyBootstrapPayload(payload.user as AuthUser, payload.data);
        } catch (err) {
          console.error("Bootstrap refresh error:", err);
          setAuthLoading(false);
        } finally {
          bootstrapInFlightRef.current = null;
        }
      })();

      bootstrapInFlightRef.current = run;
      return run;
    },
    [applyBootstrapPayload, clearEntities]
  );

  // Run initial bootstrap ONCE on app mount (guards React StrictMode double-invoke)
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    void refreshData({ force: true });
  }, [refreshData]);

  // Real-time sync across tabs & devices via Supabase Realtime Broadcast
  // Keyed on primitive IDs so updating currentUser data never tears down the WebSocket or re-triggers bootstrap
  const currentUserId = currentUser?.id ?? null;
  const currentAssignedBuildingId = currentUser?.assignedBuildingId ?? null;

  useEffect(() => {
    if (!currentUserId) {
      realtimeConnectedRef.current = false;
      setRealtimeConnected(false);
      return;
    }

    let lastSyncToastAt = 0;
    const unsubscribe = subscribeRealtimeSync(
      (payload) => {
        if (payload.actorId && payload.actorId === currentUserId) return;
        if (
          currentAssignedBuildingId &&
          payload.buildingId &&
          payload.buildingId !== currentAssignedBuildingId
        ) {
          return;
        }
        void refreshData({ force: true });
        const now = Date.now();
        if (payload.summary && now - lastSyncToastAt > 2000) {
          lastSyncToastAt = now;
          toast.info(`Live update: ${payload.summary}`);
        }
      },
      (connected) => {
        realtimeConnectedRef.current = connected;
        setRealtimeConnected(connected);
      }
    );

    // Passive refresh only when returning to a previously hidden tab (subject to 4s cooldown)
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshData({ force: false });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Gentle fallback sync ONLY when Realtime WebSocket is disconnected
    const fallbackInterval = window.setInterval(() => {
      if (document.visibilityState === "visible" && !realtimeConnectedRef.current) {
        void refreshData({ force: false });
      }
    }, 10000);

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(fallbackInterval);
    };
  }, [currentUserId, currentAssignedBuildingId, refreshData]);

  const persist = useCallback(
    async (url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body: unknown) => {
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Failed to save changes" }));
          toast.error(err.error ?? "Failed to save changes to database");
          await refreshData({ force: true });
          return null;
        }
        return await res.json();
      } catch (err) {
        console.error("Persist error:", err);
        toast.error("Network error while saving to database");
        await refreshData({ force: true });
        return null;
      }
    },
    [refreshData]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      try {
        authEpochRef.current += 1;
        bootstrapInFlightRef.current = null;
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const payload = await res.json();
        if (!res.ok) {
          return { ok: false, error: payload.error ?? "Invalid email or password." };
        }
        const user = payload.user as AuthUser;
        // Clear previous role's entity state immediately to prevent any cross-role data leak
        clearEntities();
        setSelectedBuildingId(user.assignedBuildingId ?? "all");

        // Hydrate immediately from the login response (0 extra /api/bootstrap round-trip!)
        if (payload.data) {
          applyBootstrapPayload(user, payload.data);
        } else {
          setAuthLoading(true);
          setCurrentUser(user);
          await refreshData({ force: true });
        }
        return { ok: true, user };
      } catch {
        setAuthLoading(false);
        return { ok: false, error: "Unable to connect to authentication server." };
      }
    },
    [applyBootstrapPayload, clearEntities, refreshData]
  );

  const logout = useCallback(async () => {
    authEpochRef.current += 1;
    bootstrapInFlightRef.current = null;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setCurrentUser(null);
      setDbSynced(false);
      setSelectedBuildingId("all");
      lastBootstrapAtRef.current = Date.now();
      clearEntities();
    }
  }, [clearEntities]);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("sora-m3-theme") : null;
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    }
    const savedLocale = typeof window !== "undefined" ? localStorage.getItem("sora-m3-locale") : null;
    if (savedLocale === "en" || savedLocale === "ja") {
      setLocale(savedLocale);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("sora-m3-locale", locale);
    }
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("sora-m3-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const getBuildingName = (id: string) =>
    buildings.find((b) => b.id === id)?.name ?? (id === "all" ? "All Buildings" : "Unknown Building");

  const filterByBuilding = <T extends { buildingId: string }>(items: T[]): T[] => {
    if (selectedBuildingId === "all") return items;
    return items.filter((item) => item.buildingId === selectedBuildingId);
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        locale,
        setLocale,
        selectedBuildingId,
        setSelectedBuildingId: (id) => {
          if (currentUser?.assignedBuildingId) return;
          setSelectedBuildingId(id);
        },
        commandOpen,
        setCommandOpen,
        currentUser,
        authLoading,
        dbSynced,
        realtimeConnected,
        refreshData,
        login,
        logout,

        buildings,
        addBuilding: async (b) => {
          const item: Building = { ...b, id: `bld-${Date.now()}` };
          setBuildings((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/buildings", "POST", item));
        },
        updateBuilding: async (b) => {
          setBuildings((prev) => prev.map((x) => (x.id === b.id ? b : x)));
          return Boolean(await persist("/api/entities/buildings", "PATCH", b));
        },

        units,
        addUnit: async (u) => {
          const item: Unit = { ...u, id: `u-${Date.now()}` };
          setUnits((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/units", "POST", item));
        },
        updateUnit: async (u) => {
          setUnits((prev) => prev.map((x) => (x.id === u.id ? u : x)));
          return Boolean(await persist("/api/entities/units", "PATCH", u));
        },

        tenants,
        addTenant: async (t) => {
          const item: Tenant = { ...t, id: `ten-${Date.now()}` };
          setTenants((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/tenants", "POST", item));
        },
        updateTenant: async (t) => {
          setTenants((prev) => prev.map((x) => (x.id === t.id ? t : x)));
          return Boolean(await persist("/api/entities/tenants", "PATCH", t));
        },

        visitorPasses,
        addVisitorPass: async (v) => {
          const item: VisitorPass = {
            ...v,
            id: `vp-${Date.now()}`,
            code: `VP-${uidSuffix()}`,
            status: currentUser?.role === "TENANT" ? "Pending Approval" : v.status,
          };
          setVisitorPasses((prev) => [item, ...prev]);
          const ok = Boolean(await persist("/api/entities/visitorPasses", "POST", item));
          if (ok) {
            void broadcastSyncEvent({
              resource: "pass",
              actorId: currentUser?.id,
              buildingId: item.buildingId,
              summary: `New visitor pass for ${item.visitorName} (Unit ${item.unitNumber})`,
            });
          }
          return ok;
        },
        updateVisitorPassStatus: async (id, status) => {
          const target = visitorPasses.find((v) => v.id === id);
          setVisitorPasses((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
          const ok = Boolean(await persist("/api/entities/visitorPasses", "PATCH", { id, status }));
          if (ok) {
            void broadcastSyncEvent({
              resource: "pass",
              actorId: currentUser?.id,
              buildingId: target?.buildingId,
              summary: `Visitor pass ${target?.code ?? ""} marked ${status}`,
            });
          }
          return ok;
        },

        leaseTemplates,
        addLeaseTemplate: async (lt) => {
          const item: LeaseTemplate = { ...lt, id: `lt-${Date.now()}` };
          setLeaseTemplates((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/leaseTemplates", "POST", item));
        },

        leaseAgreements,
        addLeaseAgreement: async (la) => {
          const item: LeaseAgreement = {
            ...la,
            id: `la-${Date.now()}`,
            leaseNumber: `LSE-${new Date().getFullYear()}-${uidSuffix().slice(-4)}`,
          };
          setLeaseAgreements((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/leaseAgreements", "POST", item));
        },
        updateLeaseStatus: async (id, status) => {
          setLeaseAgreements((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
          return Boolean(await persist("/api/entities/leaseAgreements", "PATCH", { id, status }));
        },

        tasks,
        addTask: async (t) => {
          const item: TaskItem = {
            ...t,
            id: `tsk-${Date.now()}`,
            code: `TSK-${uidSuffix().slice(-4)}`,
          };
          setTasks((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/tasks", "POST", item));
        },
        updateTaskStatus: async (id, status) => {
          setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
          return Boolean(await persist("/api/entities/tasks", "PATCH", { id, status }));
        },

        maintenanceRequests,
        addMaintenanceRequest: async (r) => {
          const item: MaintenanceRequest = {
            ...r,
            id: `mr-${Date.now()}`,
            code: `REQ-${uidSuffix().slice(-4)}`,
            createdAt: todayIso,
            status: currentUser?.role === "TENANT" ? "New" : r.status,
          };
          setMaintenanceRequests((prev) => [item, ...prev]);
          const ok = Boolean(await persist("/api/entities/maintenanceRequests", "POST", item));
          if (ok) {
            void broadcastSyncEvent({
              resource: "maintenance",
              actorId: currentUser?.id,
              buildingId: item.buildingId,
              summary: `New maintenance ticket from Unit ${item.unitNumber}: ${item.title}`,
            });
          }
          return ok;
        },
        convertRequestToWorkOrder: async (requestId) => {
          const req = maintenanceRequests.find((r) => r.id === requestId);
          if (!req) return false;
          const workOrderId = `wo-${Date.now()}`;
          const workOrderCode = `WO-${uidSuffix().slice(-4)}`;
          const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
          setMaintenanceRequests((prev) =>
            prev.map((r) => (r.id === requestId ? { ...r, status: "Converted to WO" } : r))
          );
          setWorkOrders((prev) => [
            {
              id: workOrderId,
              code: workOrderCode,
              buildingId: req.buildingId,
              unitNumber: req.unitNumber,
              title: req.title,
              assignee: "Kenji Sato",
              priority: req.priority,
              status: "Scheduled",
              estimatedCost: 25000,
              scheduledDate: tomorrowIso,
            },
            ...prev,
          ]);
          const ok = Boolean(
            await persist("/api/maintenance/convert", "POST", {
              requestId,
              workOrderId,
              workOrderCode,
            })
          );
          if (ok) {
            void broadcastSyncEvent({
              resource: "workOrder",
              actorId: currentUser?.id,
              buildingId: req.buildingId,
              summary: `Ticket ${req.code} scheduled as Work Order ${workOrderCode}`,
            });
          }
          return ok;
        },

        workOrders,
        addWorkOrder: async (w) => {
          const item: WorkOrder = {
            ...w,
            id: `wo-${Date.now()}`,
            code: `WO-${uidSuffix().slice(-4)}`,
          };
          setWorkOrders((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/workOrders", "POST", item));
        },
        updateWorkOrderStatus: async (id, status) => {
          setWorkOrders((prev) => prev.map((w) => (w.id === id ? { ...w, status } : w)));
          return Boolean(await persist("/api/entities/workOrders", "PATCH", { id, status }));
        },

        schedules,
        addSchedule: async (s) => {
          const item: MaintenanceSchedule = { ...s, id: `sch-${Date.now()}` };
          setSchedules((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/schedules", "POST", item));
        },

        inspections,
        addInspection: async (i) => {
          const item: Inspection = { ...i, id: `ins-${Date.now()}` };
          setInspections((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/inspections", "POST", item));
        },

        inspectionTemplates,
        addInspectionTemplate: async (it) => {
          const item: InspectionTemplate = { ...it, id: `it-${Date.now()}` };
          setInspectionTemplates((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/inspectionTemplates", "POST", item));
        },

        parts,
        addPart: async (p) => {
          const item: PartInventoryItem = { ...p, id: `prt-${Date.now()}` };
          setParts((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/parts", "POST", item));
        },

        facilities,
        addFacility: async (f) => {
          const item: Facility = { ...f, id: `fac-${Date.now()}` };
          setFacilities((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/facilities", "POST", item));
        },
        updateFacility: async (f) => {
          setFacilities((prev) => prev.map((x) => (x.id === f.id ? f : x)));
          return Boolean(await persist("/api/entities/facilities", "PATCH", f));
        },

        bookings,
        addBooking: async (b) => {
          const item: FacilityBooking = { ...b, id: `bk-${Date.now()}` };
          const res = await persist("/api/entities/bookings", "POST", item);
          if (!res) return false;
          const saved: FacilityBooking = res.item ?? item;
          setBookings((prev) => [saved, ...prev]);
          void broadcastSyncEvent({
            resource: "booking",
            actorId: currentUser?.id,
            buildingId: saved.buildingId,
            summary: `Facility booking for Unit ${saved.unitNumber} on ${saved.date} (${saved.timeSlot})`,
          });
          return true;
        },
        updateBookingStatus: async (id, status) => {
          const target = bookings.find((b) => b.id === id);
          setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
          const ok = Boolean(await persist("/api/entities/bookings", "PATCH", { id, status }));
          if (ok) {
            void broadcastSyncEvent({
              resource: "booking",
              actorId: currentUser?.id,
              buildingId: target?.buildingId,
              summary: `Facility booking updated to ${status}`,
            });
          }
          return ok;
        },

        services,
        addService: async (s) => {
          const item: CatalogService = { ...s, id: `srv-${Date.now()}` };
          setServices((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/services", "POST", item));
        },
        updateService: async (s) => {
          setServices((prev) => prev.map((x) => (x.id === s.id ? s : x)));
          return Boolean(await persist("/api/entities/services", "PATCH", s));
        },

        serviceRequests,
        addServiceRequest: async (r) => {
          const item: ServiceRequestItem = {
            ...r,
            id: `sr-${Date.now()}`,
            code: `SRQ-${uidSuffix().slice(-4)}`,
            createdAt: todayIso,
          };
          setServiceRequests((prev) => [item, ...prev]);
          const ok = Boolean(await persist("/api/entities/serviceRequests", "POST", item));
          if (ok) {
            void broadcastSyncEvent({
              resource: "service",
              actorId: currentUser?.id,
              buildingId: item.buildingId,
              summary: `New service order from Unit ${item.unitNumber}: ${item.serviceName}`,
            });
          }
          return ok;
        },
        updateServiceRequestStatus: async (id, status) => {
          const target = serviceRequests.find((r) => r.id === id);
          setServiceRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
          const ok = Boolean(await persist("/api/entities/serviceRequests", "PATCH", { id, status }));
          if (ok) {
            void broadcastSyncEvent({
              resource: "service",
              actorId: currentUser?.id,
              buildingId: target?.buildingId,
              summary: `Service request ${target?.code ?? ""} marked ${status}`,
            });
          }
          return ok;
        },

        foodItems,
        addFoodItem: async (f) => {
          const item: FoodMenuItem = { ...f, id: `fd-${Date.now()}` };
          setFoodItems((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/foodItems", "POST", item));
        },
        updateFoodItem: async (f) => {
          setFoodItems((prev) => prev.map((x) => (x.id === f.id ? f : x)));
          return Boolean(await persist("/api/entities/foodItems", "PATCH", f));
        },

        announcements,
        addAnnouncement: async (a) => {
          const item: AnnouncementItem = { ...a, id: `ann-${Date.now()}`, createdAt: todayIso };
          setAnnouncements((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/announcements", "POST", item));
        },

        chats,
        sendChatMessage: async (threadId, text) => {
          const sender = currentUser?.role === "TENANT" ? "tenant" : "admin";
          const messageId = `m-${Date.now()}`;
          if (threadId) {
            setChats((prev) =>
              prev.map((c) =>
                c.id === threadId
                  ? {
                      ...c,
                      unreadCount: sender === "tenant" ? c.unreadCount + 1 : 0,
                      aiHandover: sender === "tenant",
                      updatedAt: "Just now",
                      messages: [
                        ...c.messages,
                        { id: messageId, sender, text, timestamp: "Just now" },
                      ],
                    }
                  : c
              )
            );
          }
          const res = await persist("/api/chat/messages", "POST", { threadId, text, messageId });
          if (res?.thread) {
            setChats((prev) => {
              const exists = prev.some((c) => c.id === res.thread.id);
              return exists
                ? prev.map((c) => (c.id === res.thread.id ? res.thread : c))
                : [res.thread, ...prev];
            });
            void broadcastSyncEvent({
              resource: "chat",
              actorId: currentUser?.id,
              buildingId: res.thread.buildingId,
              summary:
                sender === "tenant"
                  ? `New message from ${res.thread.tenantName} (Unit ${res.thread.unitNumber})`
                  : `${currentUser?.name ?? "Staff"} sent a message in Unit ${res.thread.unitNumber} chat`,
            });
          }
          return Boolean(res);
        },
        updateChatStatus: async (threadId, status) => {
          setChats((prev) =>
            prev.map((c) => (c.id === threadId ? { ...c, status, unreadCount: 0 } : c))
          );
          return Boolean(await persist("/api/chat/messages", "PATCH", { threadId, status }));
        },

        faqs,
        addFaq: async (f) => {
          const item: FaqItem = { ...f, id: `faq-${Date.now()}` };
          setFaqs((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/faqs", "POST", item));
        },

        surveys,
        addSurvey: async (s) => {
          const item: SurveyItem = { ...s, id: `sur-${Date.now()}`, responsesCount: 0 };
          setSurveys((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/surveys", "POST", item));
        },

        news,
        addNews: async (n) => {
          const item: NewsArticle = { ...n, id: `nw-${Date.now()}`, createdAt: todayIso };
          setNews((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/news", "POST", item));
        },

        invoices,
        addInvoice: async (inv) => {
          const item: InvoiceItem = {
            ...inv,
            id: `inv-${Date.now()}`,
            invoiceNumber: `INV-${new Date().getFullYear()}-${uidSuffix().slice(-4)}`,
          };
          setInvoices((prev) => [item, ...prev]);
          return Boolean(await persist("/api/entities/invoices", "POST", item));
        },
        updateInvoiceStatus: async (id, status) => {
          const target = invoices.find((i) => i.id === id);
          setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
          const ok = Boolean(await persist("/api/entities/invoices", "PATCH", { id, status }));
          if (ok) {
            void broadcastSyncEvent({
              resource: "invoice",
              actorId: currentUser?.id,
              buildingId: target?.buildingId,
              summary: `Invoice ${target?.invoiceNumber ?? ""} marked ${status}`,
            });
          }
          return ok;
        },

        files,
        addFile: async (f) => {
          const item: LibraryFile = { ...f, id: `fl-${Date.now()}`, uploadedAt: todayIso };
          setFiles((prev) => [item, ...prev]);
          const ok = Boolean(await persist("/api/entities/files", "POST", item));
          if (ok) {
            void broadcastSyncEvent({
              resource: "file",
              actorId: currentUser?.id,
              buildingId: item.buildingId,
              summary: `Uploaded file "${item.title}"`,
            });
          }
          return ok;
        },
        deleteFiles: async (ids) => {
          setFiles((prev) => prev.filter((f) => !ids.includes(f.id)));
          return Boolean(await persist("/api/entities/files", "DELETE", { ids }));
        },

        settings,
        updateSettings: async (next) => {
          setSettings(next);
          return Boolean(await persist("/api/settings", "PUT", next));
        },

        notifications,
        markNotificationRead: async (id) => {
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
          await fetch("/api/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          }).catch(() => {});
        },
        markAllNotificationsRead: async () => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          await fetch("/api/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ markAll: true }),
          }).catch(() => {});
        },
        markThreadNotificationsRead: async (threadId) => {
          setNotifications((prev) =>
            prev.map((n) => (n.threadId === threadId ? { ...n, read: true } : n))
          );
          await fetch("/api/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ threadId }),
          }).catch(() => {});
        },

        getBuildingName,
        filterByBuilding,
      }}
    >
      <MuiThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppProvider");
  return ctx;
}
