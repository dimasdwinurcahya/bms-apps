import { prisma } from "./prisma";
import type { AuthUser } from "./rbac";
import { toNotificationDTO } from "./notifications";
import {
  toAnnouncementDTO,
  toBookingDTO,
  toBuildingDTO,
  toChatThreadDTO,
  toFacilityDTO,
  toFaqDTO,
  toFileDTO,
  toFoodItemDTO,
  toInspectionDTO,
  toInspectionTemplateDTO,
  toInvoiceDTO,
  toLeaseAgreementDTO,
  toLeaseTemplateDTO,
  toMaintenanceRequestDTO,
  toNewsDTO,
  toPartDTO,
  toScheduleDTO,
  toServiceDTO,
  toServiceRequestDTO,
  toSettingsDTO,
  toSurveyDTO,
  toTaskDTO,
  toTenantDTO,
  toUnitDTO,
  toVisitorPassDTO,
  toWorkOrderDTO,
} from "./serializers";

/**
 * Loads all RBAC-scoped operational datasets in ONE single parallel Promise.all wave
 * (zero sequential tenant/unit waterfalls, skipping unused tables per role).
 */
export async function loadBootstrapData(user: AuthUser) {
  const scopedBld = user.assignedBuildingId;
  const isTenant = user.role === "TENANT";
  const isOpsStaff = user.role === "OPS_STAFF";

  const buildingWhere = scopedBld ? { id: scopedBld } : {};
  const bFilter = scopedBld ? { buildingId: scopedBld } : {};

  // Every query executes in parallel in a single Promise.all wave.
  // For TENANT, building-scoped tables (units, maintenanceRequests, workOrders, bookings) are fetched
  // alongside tenant in the same parallel batch and strictly filtered to the tenant's unit afterward.
  const [
    buildings,
    rawUnits,
    tenants,
    visitorPasses,
    leaseTemplates,
    leaseAgreements,
    tasks,
    rawMaintenanceRequests,
    rawWorkOrders,
    schedules,
    inspections,
    inspectionTemplates,
    parts,
    facilities,
    rawBookings,
    services,
    serviceRequests,
    foodItems,
    announcements,
    chats,
    faqs,
    surveys,
    news,
    invoices,
    files,
    settingRow,
    notifications,
  ] = await Promise.all([
    prisma.building.findMany({ where: buildingWhere, orderBy: { createdAt: "asc" } }),
    prisma.unit.findMany({ where: bFilter, orderBy: { unitNumber: "asc" } }),
    prisma.tenant.findMany({
      where: isTenant && user.tenantId ? { id: user.tenantId } : bFilter,
      orderBy: { createdAt: "desc" },
    }),
    prisma.visitorPass.findMany({
      where: isTenant && user.tenantId ? { tenantId: user.tenantId } : bFilter,
      orderBy: { createdAt: "desc" },
    }),
    isTenant || isOpsStaff
      ? Promise.resolve([])
      : prisma.leaseTemplate.findMany({ orderBy: { createdAt: "desc" } }),
    isOpsStaff
      ? Promise.resolve([])
      : prisma.leaseAgreement.findMany({
          where: isTenant && user.tenantId ? { tenantId: user.tenantId } : bFilter,
          orderBy: { createdAt: "desc" },
        }),
    isTenant
      ? Promise.resolve([])
      : prisma.taskItem.findMany({ where: bFilter, orderBy: { createdAt: "desc" } }),
    prisma.maintenanceRequest.findMany({
      where: bFilter,
      orderBy: { createdAt: "desc" },
    }),
    prisma.workOrder.findMany({
      where: bFilter,
      orderBy: { createdAt: "desc" },
    }),
    isTenant
      ? Promise.resolve([])
      : prisma.maintenanceSchedule.findMany({ where: bFilter }),
    isTenant
      ? Promise.resolve([])
      : prisma.inspection.findMany({ where: bFilter }),
    isTenant ? Promise.resolve([]) : prisma.inspectionTemplate.findMany(),
    isTenant
      ? Promise.resolve([])
      : prisma.partInventoryItem.findMany({ where: bFilter }),
    prisma.facility.findMany({ where: bFilter }),
    prisma.facilityBooking.findMany({ where: bFilter }),
    prisma.catalogService.findMany({ where: bFilter }),
    prisma.serviceRequestItem.findMany({
      where: isTenant && user.tenantId ? { tenantId: user.tenantId } : bFilter,
    }),
    prisma.foodMenuItem.findMany({ where: bFilter }),
    prisma.announcementItem.findMany({
      where: isTenant ? { ...bFilter, status: "Published" } : bFilter,
      orderBy: { createdAt: "desc" },
    }),
    prisma.chatThread.findMany({
      where: isTenant && user.tenantId ? { tenantId: user.tenantId } : bFilter,
      include: { messages: { orderBy: { createdAt: "asc" } } },
    }),
    prisma.faqItem.findMany({
      where: scopedBld ? { OR: [{ buildingId: scopedBld }, { buildingId: "all" }] } : {},
    }),
    isTenant
      ? Promise.resolve([])
      : prisma.surveyItem.findMany({ where: bFilter }),
    prisma.newsArticle.findMany({
      where: isTenant ? { ...bFilter, status: "Published" } : bFilter,
    }),
    isOpsStaff
      ? Promise.resolve([])
      : prisma.invoiceItem.findMany({
          where: isTenant && user.tenantId ? { tenantId: user.tenantId } : bFilter,
          orderBy: { createdAt: "desc" },
        }),
    isOpsStaff
      ? Promise.resolve([])
      : prisma.libraryFile.findMany({
          where: isTenant ? { ...bFilter, visibleToTenants: true } : bFilter,
        }),
    prisma.systemSetting.findUnique({ where: { id: "global" } }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  // Enforce strict unit-level isolation for TENANT in memory (eliminating 2 extra sequential DB round-trips)
  const tenantRecord = isTenant ? tenants[0] ?? null : null;
  const tenantUnit =
    isTenant && tenantRecord
      ? rawUnits.find((u) => u.id === tenantRecord.unitId) ?? null
      : null;

  const units =
    isTenant && tenantUnit ? [tenantUnit] : isTenant ? [] : rawUnits;
  const maintenanceRequests =
    isTenant && tenantUnit
      ? rawMaintenanceRequests.filter(
          (r) =>
            r.buildingId === tenantUnit.buildingId &&
            r.unitNumber === tenantUnit.unitNumber
        )
      : isTenant
        ? []
        : rawMaintenanceRequests;
  const workOrders =
    isTenant && tenantUnit
      ? rawWorkOrders.filter(
          (w) =>
            w.buildingId === tenantUnit.buildingId &&
            w.unitNumber === tenantUnit.unitNumber
        )
      : isTenant
        ? []
        : rawWorkOrders;
  const bookings =
    isTenant && tenantUnit
      ? rawBookings.filter(
          (b) =>
            b.buildingId === tenantUnit.buildingId &&
            b.unitNumber === tenantUnit.unitNumber
        )
      : isTenant
        ? []
        : rawBookings;

  return {
    buildings: buildings.map(toBuildingDTO),
    units: units.map(toUnitDTO),
    tenants: tenants.map(toTenantDTO),
    visitorPasses: visitorPasses.map(toVisitorPassDTO),
    leaseTemplates: leaseTemplates.map(toLeaseTemplateDTO),
    leaseAgreements: leaseAgreements.map(toLeaseAgreementDTO),
    tasks: tasks.map(toTaskDTO),
    maintenanceRequests: maintenanceRequests.map(toMaintenanceRequestDTO),
    workOrders: workOrders.map(toWorkOrderDTO),
    schedules: schedules.map(toScheduleDTO),
    inspections: inspections.map(toInspectionDTO),
    inspectionTemplates: inspectionTemplates.map(toInspectionTemplateDTO),
    parts: parts.map(toPartDTO),
    facilities: facilities.map(toFacilityDTO),
    bookings: bookings.map(toBookingDTO),
    services: services.map(toServiceDTO),
    serviceRequests: serviceRequests.map(toServiceRequestDTO),
    foodItems: foodItems.map(toFoodItemDTO),
    announcements: announcements.map(toAnnouncementDTO),
    chats: chats.map(toChatThreadDTO),
    faqs: faqs.map(toFaqDTO),
    surveys: surveys.map(toSurveyDTO),
    news: news.map(toNewsDTO),
    invoices: invoices.map(toInvoiceDTO),
    files: files.map(toFileDTO),
    settings: toSettingsDTO(settingRow),
    notifications: notifications.map(toNotificationDTO),
  };
}
