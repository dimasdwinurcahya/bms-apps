import type {
  AnnouncementItem,
  Building,
  CatalogService,
  ChatThread,
  Facility,
  FacilityBooking,
  FaqItem,
  FoodMenuItem,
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
  VisitorPass,
  WorkOrder,
} from "./mock-data";
import { INITIAL_SETTINGS } from "./mock-data";

function safeParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const toBuildingDTO = (row: any): Building => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  type: row.type,
  status: row.status,
  floors: row.floors,
  parkingSpaces: row.parkingSpaces,
  yearBuilt: row.yearBuilt,
  description: row.description,
  address: row.address,
  city: row.city,
  state: row.state,
  postalCode: row.postalCode,
  country: row.country,
  phone: row.phone,
  email: row.email,
  amenities: safeParse(row.amenitiesJson, []),
  policies: safeParse(row.policiesJson, {
    requireVisitorApproval: true,
    enableFamilyAccounts: true,
    petsAllowed: false,
  }),
  accentGradient: row.accentGradient,
});

export const toUnitDTO = (row: any): Unit => ({
  id: row.id,
  buildingId: row.buildingId,
  unitNumber: row.unitNumber,
  displayName: row.displayName ?? undefined,
  type: row.type,
  floor: row.floor,
  designation: row.designation,
  sizeSqm: row.sizeSqm,
  status: row.status,
  ownershipType: row.ownershipType,
  rentAmount: row.rentAmount,
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  livingRooms: row.livingRooms,
  amenities: safeParse(row.amenitiesJson, []),
  notes: row.notes ?? undefined,
});

export const toTenantDTO = (row: any): Tenant => ({
  id: row.id,
  buildingId: row.buildingId,
  unitId: row.unitId,
  name: row.name,
  email: row.email,
  phone: row.phone,
  idNumber: row.idNumber,
  gender: row.gender,
  birthDate: row.birthDate,
  address: row.address,
  postalCode: row.postalCode,
  moveInDate: row.moveInDate,
  moveOutDate: row.moveOutDate ?? undefined,
  status: row.status,
  depositPaid: row.depositPaid,
  depositReturned: row.depositReturned,
  familyMembers: safeParse(row.familyMembersJson, []),
  pets: safeParse(row.petsJson, []),
  emergencyContacts: safeParse(row.emergencyContactsJson, []),
  notes: row.notes ?? undefined,
});

export const toVisitorPassDTO = (row: any): VisitorPass => ({
  id: row.id,
  code: row.code,
  buildingId: row.buildingId,
  tenantId: row.tenantId,
  unitNumber: row.unitNumber,
  visitorName: row.visitorName,
  visitorPhone: row.visitorPhone,
  purpose: row.purpose,
  validFrom: row.validFrom,
  validUntil: row.validUntil,
  status: row.status,
});

export const toLeaseTemplateDTO = (row: any): LeaseTemplate => ({
  id: row.id,
  name: row.name,
  description: row.description,
  leaseType: row.leaseType,
  scope: row.scope,
  buildingId: row.buildingId ?? undefined,
  version: row.version,
  content: row.content,
  effectiveFrom: row.effectiveFrom,
  effectiveUntil: row.effectiveUntil ?? undefined,
  requiredClauses: safeParse(row.requiredClausesJson, []),
  active: row.active,
});

export const toLeaseAgreementDTO = (row: any): LeaseAgreement => ({
  id: row.id,
  leaseNumber: row.leaseNumber,
  buildingId: row.buildingId,
  unitId: row.unitId,
  tenantId: row.tenantId,
  templateId: row.templateId ?? undefined,
  type: row.type,
  startDate: row.startDate,
  endDate: row.endDate,
  renewalClause: row.renewalClause,
  monthlyRent: row.monthlyRent,
  securityDeposit: row.securityDeposit,
  maintenanceFee: row.maintenanceFee,
  parkingFee: row.parkingFee,
  paymentDueDay: row.paymentDueDay,
  paymentMethod: row.paymentMethod,
  maxOccupants: row.maxOccupants,
  petsAllowed: row.petsAllowed,
  smokingAllowed: row.smokingAllowed,
  signingMethod: row.signingMethod,
  status: row.status,
  specialTerms: row.specialTerms ?? undefined,
});

export const toTaskDTO = (row: any): TaskItem => ({
  id: row.id,
  code: row.code,
  buildingId: row.buildingId,
  unitNumber: row.unitNumber ?? undefined,
  title: row.title,
  description: row.description,
  type: row.type,
  status: row.status,
  priority: row.priority,
  severity: row.severity,
  assignedTo: row.assignedTo,
  dueDate: row.dueDate,
});

export const toMaintenanceRequestDTO = (row: any): MaintenanceRequest => ({
  id: row.id,
  code: row.code,
  buildingId: row.buildingId,
  unitNumber: row.unitNumber,
  tenantName: row.tenantName,
  title: row.title,
  category: row.category,
  priority: row.priority,
  status: row.status,
  photoUrl: row.photoUrl ?? undefined,
  createdAt: row.createdAt,
});

export const toWorkOrderDTO = (row: any): WorkOrder => ({
  id: row.id,
  code: row.code,
  buildingId: row.buildingId,
  unitNumber: row.unitNumber,
  title: row.title,
  assignee: row.assignee,
  priority: row.priority,
  status: row.status,
  estimatedCost: row.estimatedCost,
  scheduledDate: row.scheduledDate,
});

export const toScheduleDTO = (row: any): MaintenanceSchedule => ({
  id: row.id,
  buildingId: row.buildingId,
  title: row.title,
  description: row.description,
  frequency: row.frequency,
  interval: row.interval,
  dayOfMonth: row.dayOfMonth,
  priority: row.priority,
  preferredTime: row.preferredTime,
  estimatedMinutes: row.estimatedMinutes,
  nextRun: row.nextRun,
});

export const toInspectionDTO = (row: any): Inspection => ({
  id: row.id,
  buildingId: row.buildingId,
  unitNumber: row.unitNumber ?? undefined,
  type: row.type,
  date: row.date,
  inspector: row.inspector,
  status: row.status,
  templateName: row.templateName ?? undefined,
});

export const toInspectionTemplateDTO = (row: any): InspectionTemplate => ({
  id: row.id,
  name: row.name,
  description: row.description,
  appliesTo: row.appliesTo,
  active: row.active,
  items: safeParse(row.itemsJson, []),
});

export const toPartDTO = (row: any): PartInventoryItem => ({
  id: row.id,
  buildingId: row.buildingId,
  sku: row.sku,
  name: row.name,
  category: row.category,
  quantity: row.quantity,
  minStock: row.minStock,
  unitCost: row.unitCost,
  location: row.location,
});

export const toFacilityDTO = (row: any): Facility => ({
  id: row.id,
  buildingId: row.buildingId,
  name: row.name,
  description: row.description,
  type: row.type,
  status: row.status,
  rateAmount: row.rateAmount,
  ratePeriod: row.ratePeriod,
  minPeople: row.minPeople,
  maxPeople: row.maxPeople,
  minUsageMinutes: row.minUsageMinutes,
  maxUsageMinutes: row.maxUsageMinutes,
  bufferBefore: row.bufferBefore,
  bufferAfter: row.bufferAfter,
  minNoticeHours: row.minNoticeHours,
  maxNoticeHours: row.maxNoticeHours,
  cancellationWindowHours: row.cancellationWindowHours,
  cancellationFinePct: row.cancellationFinePct,
  allowedFor: row.allowedFor,
  requiresApproval: row.requiresApproval,
  allowOverlap: row.allowOverlap,
  equipment: row.equipment,
  operatingHours: safeParse(row.operatingHoursJson, {
    weekday: { open: true, start: "08:00", end: "21:00" },
    saturday: { open: true, start: "09:00", end: "20:00" },
    sunday: { open: true, start: "09:00", end: "19:00" },
    holiday: { open: false, start: "09:00", end: "18:00" },
  }),
});

export const toBookingDTO = (row: any): FacilityBooking => ({
  id: row.id,
  buildingId: row.buildingId,
  facilityId: row.facilityId,
  tenantName: row.tenantName,
  unitNumber: row.unitNumber,
  date: row.date,
  timeSlot: row.timeSlot,
  guests: row.guests,
  totalAmount: row.totalAmount,
  status: row.status,
});

export const toServiceDTO = (row: any): CatalogService => ({
  id: row.id,
  buildingId: row.buildingId,
  serviceKind: row.serviceKind,
  name: row.name,
  nameJa: row.nameJa ?? undefined,
  description: row.description,
  category: row.category,
  providerType: row.providerType,
  providerName: row.providerName ?? undefined,
  unitTypeScope: row.unitTypeScope,
  ownershipTypeScope: row.ownershipTypeScope,
  billingType: row.billingType,
  billingFrequency: row.billingFrequency ?? undefined,
  amount: row.amount,
  mandatory: row.mandatory,
  requiresApproval: row.requiresApproval,
  cancellationPolicy: row.cancellationPolicy,
  status: row.status,
  operatingHours: safeParse(row.operatingHoursJson, {
    weekday: { open: true, start: "09:00", end: "18:00" },
    saturday: { open: true, start: "10:00", end: "16:00" },
    sunday: { open: false, start: "10:00", end: "16:00" },
    holiday: { open: false, start: "10:00", end: "16:00" },
  }),
});

export const toServiceRequestDTO = (row: any): ServiceRequestItem => ({
  id: row.id,
  code: row.code,
  buildingId: row.buildingId,
  serviceId: row.serviceId,
  serviceName: row.serviceName,
  serviceKind: row.serviceKind,
  tenantId: row.tenantId,
  tenantName: row.tenantName,
  unitNumber: row.unitNumber,
  requestType: row.requestType,
  quantity: row.quantity,
  unitPrice: row.unitPrice,
  totalAmount: row.totalAmount,
  status: row.status,
  createdAt: row.createdAt,
  notes: row.notes ?? undefined,
});

export const toFoodItemDTO = (row: any): FoodMenuItem => ({
  id: row.id,
  buildingId: row.buildingId,
  nameEn: row.nameEn,
  nameJa: row.nameJa,
  prepTimeMinutes: row.prepTimeMinutes,
  categories: safeParse(row.categoriesJson, []),
  dietaryTags: safeParse(row.dietaryTagsJson, []),
  basePrice: row.basePrice,
  pricingType: row.pricingType,
  availability: row.availability,
  ingredients: row.ingredients,
  calories: row.calories,
  protein: row.protein,
  carbs: row.carbs,
  fat: row.fat,
  allergens: safeParse(row.allergensJson, []),
  modifiers: safeParse(row.modifiersJson, []),
});

export const toAnnouncementDTO = (row: any): AnnouncementItem => ({
  id: row.id,
  buildingId: row.buildingId,
  title: row.title,
  titleJa: row.titleJa ?? undefined,
  content: row.content,
  contentJa: row.contentJa ?? undefined,
  targetAudience: row.targetAudience,
  type: row.type,
  priority: row.priority,
  channels: safeParse(row.channelsJson, []),
  status: row.status,
  publishAt: row.publishAt ?? undefined,
  expiresAt: row.expiresAt ?? undefined,
  createdAt: row.createdAt,
});

export const toChatThreadDTO = (row: any): ChatThread => ({
  id: row.id,
  buildingId: row.buildingId,
  tenantId: row.tenantId,
  tenantName: row.tenantName,
  unitNumber: row.unitNumber,
  status: row.status,
  aiHandover: row.aiHandover,
  unreadCount: row.unreadCount,
  updatedAt: row.updatedAt,
  messages: (row.messages ?? []).map((m: any) => ({
    id: m.id,
    sender: m.sender,
    text: m.text,
    timestamp: m.timestamp,
  })),
});

export const toFaqDTO = (row: any): FaqItem => ({
  id: row.id,
  buildingId: row.buildingId,
  category: row.category,
  question: row.question,
  answer: row.answer,
});

export const toSurveyDTO = (row: any): SurveyItem => ({
  id: row.id,
  buildingId: row.buildingId,
  title: row.title,
  description: row.description,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  anonymous: row.anonymous,
  status: row.status,
  responsesCount: row.responsesCount,
  questions: safeParse(row.questionsJson, []),
});

export const toNewsDTO = (row: any): NewsArticle => ({
  id: row.id,
  buildingId: row.buildingId,
  title: row.title,
  excerpt: row.excerpt,
  content: row.content,
  status: row.status,
  createdAt: row.createdAt,
});

export const toInvoiceDTO = (row: any): InvoiceItem => ({
  id: row.id,
  invoiceNumber: row.invoiceNumber,
  buildingId: row.buildingId,
  tenantId: row.tenantId,
  tenantName: row.tenantName,
  unitNumber: row.unitNumber,
  leaseId: row.leaseId ?? undefined,
  mode: row.mode,
  issueDate: row.issueDate,
  dueDate: row.dueDate,
  periodStart: row.periodStart,
  periodEnd: row.periodEnd,
  status: row.status,
  lineItems: safeParse(row.lineItemsJson, []),
  notes: row.notes ?? undefined,
  internalNotes: row.internalNotes ?? undefined,
});

export const toFileDTO = (row: any): LibraryFile => ({
  id: row.id,
  buildingId: row.buildingId,
  title: row.title,
  fileName: row.fileName,
  fileUrl: row.fileUrl ?? undefined,
  category: row.category,
  sizeKb: row.sizeKb,
  status: row.status,
  uploadedBy: row.uploadedBy,
  uploadedAt: row.uploadedAt,
  expiryDate: row.expiryDate ?? undefined,
  visibleToTenants: row.visibleToTenants,
  confidential: row.confidential,
  tags: safeParse(row.tagsJson, []),
});

export const toSettingsDTO = (row: any | null): SystemSettingsState => {
  if (!row?.payloadJson) return INITIAL_SETTINGS;
  return safeParse(row.payloadJson, INITIAL_SETTINGS);
};
/* eslint-enable @typescript-eslint/no-explicit-any */
