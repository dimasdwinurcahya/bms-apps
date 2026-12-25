export type UserRole = "SUPER_ADMIN" | "BUILDING_MANAGER" | "OPS_STAFF" | "TENANT";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarInitials: string;
  assignedBuildingId: string | null;
  tenantId: string | null;
}

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    tone: "accent" | "info" | "warning" | "success";
    homePath: string;
    scopeSummary: string;
  }
> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    shortLabel: "Super Admin",
    tone: "accent",
    homePath: "/dashboard",
    scopeSummary: "All buildings · Full access & System Settings",
  },
  BUILDING_MANAGER: {
    label: "Building Manager",
    shortLabel: "Manager",
    tone: "info",
    homePath: "/dashboard",
    scopeSummary: "Sunset Residences · Property, Finance & Ops",
  },
  OPS_STAFF: {
    label: "Operations & Front Desk",
    shortLabel: "Ops Staff",
    tone: "warning",
    homePath: "/dashboard",
    scopeSummary: "Sunset Residences · Tasks, Maintenance, Passes & Chat",
  },
  TENANT: {
    label: "Resident / Tenant",
    shortLabel: "Resident",
    tone: "success",
    homePath: "/resident",
    scopeSummary: "Unit 108 · Sunset Residences Resident Portal",
  },
};

export interface DemoAccount {
  role: UserRole;
  name: string;
  email: string;
  password: string;
  initials: string;
  subtitle: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "SUPER_ADMIN",
    name: "Kenji Takahashi",
    email: "admin@sora-bms.com",
    password: "password",
    initials: "KT",
    subtitle: "All buildings · Full modules + System Settings",
  },
  {
    role: "BUILDING_MANAGER",
    name: "Aiko Tanaka",
    email: "manager@sora-bms.com",
    password: "password",
    initials: "AT",
    subtitle: "Sunset Residences · Leases, Invoices, Ops (no Settings)",
  },
  {
    role: "OPS_STAFF",
    name: "Yumi Kato",
    email: "staff@sora-bms.com",
    password: "password",
    initials: "YK",
    subtitle: "Sunset Residences · Front Desk, Maintenance & Passes",
  },
  {
    role: "TENANT",
    name: "Rylee Zulauf",
    email: "tenant@sora-bms.com",
    password: "password",
    initials: "RZ",
    subtitle: "Unit 108 · Dedicated Mobile Resident Portal (/resident)",
  },
];

const OPS_STAFF_ALLOWED_PREFIXES = [
  "/dashboard",
  "/visitor-passes",
  "/tasks",
  "/maintenance",
  "/service-requests",
  "/facilities",
  "/food-service",
  "/communications",
];

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  if (pathname === "/signin") return true;
  if (role === "TENANT") {
    return pathname === "/resident" || pathname.startsWith("/resident/");
  }
  if (pathname === "/resident" || pathname.startsWith("/resident/")) {
    return role === "SUPER_ADMIN"; // Super admin may preview /resident if desired
  }
  if (role === "SUPER_ADMIN") return true;
  if (role === "BUILDING_MANAGER") {
    return pathname !== "/settings" && !pathname.startsWith("/settings/");
  }
  if (role === "OPS_STAFF") {
    return OPS_STAFF_ALLOWED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
    );
  }
  return false;
}

const OPS_STAFF_RESOURCES = new Set([
  "visitorPasses",
  "tasks",
  "maintenanceRequests",
  "workOrders",
  "schedules",
  "inspections",
  "inspectionTemplates",
  "parts",
  "bookings",
  "serviceRequests",
  "foodItems",
  "announcements",
  "faqs",
  "surveys",
  "news",
  "chats",
]);

const TENANT_POST_RESOURCES = new Set([
  "maintenanceRequests",
  "visitorPasses",
  "serviceRequests",
  "bookings",
]);

const TENANT_PATCH_RESOURCES = new Set([
  "invoices",
  "visitorPasses",
  "bookings",
]);

export function canMutateResource(
  role: UserRole,
  resource: string,
  method: "POST" | "PATCH" | "DELETE"
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (role === "BUILDING_MANAGER") {
    if (resource === "settings") return false;
    if (resource === "buildings" && (method === "POST" || method === "DELETE")) return false;
    return true;
  }
  if (role === "OPS_STAFF") {
    return OPS_STAFF_RESOURCES.has(resource) && method !== "DELETE";
  }
  if (role === "TENANT") {
    if (method === "POST") return TENANT_POST_RESOURCES.has(resource);
    if (method === "PATCH") return TENANT_PATCH_RESOURCES.has(resource);
    return false;
  }
  return false;
}
