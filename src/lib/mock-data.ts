export interface OperatingHours {
  weekday: { open: boolean; start: string; end: string };
  saturday: { open: boolean; start: string; end: string };
  sunday: { open: boolean; start: string; end: string };
  holiday: { open: boolean; start: string; end: string };
}

export interface Building {
  id: string;
  name: string;
  slug: string;
  type: "Residential" | "Commercial" | "Mixed Use" | "Industrial";
  status: "Active" | "Inactive" | "Under Maintenance";
  floors: number;
  parkingSpaces: number;
  yearBuilt: number;
  description: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  email: string;
  amenities: string[];
  policies: {
    requireVisitorApproval: boolean;
    enableFamilyAccounts: boolean;
    petsAllowed: boolean;
  };
  accentGradient: string;
}

export interface Unit {
  id: string;
  buildingId: string;
  unitNumber: string;
  displayName?: string;
  type:
    | "Residential"
    | "Apartment"
    | "House"
    | "Condo"
    | "Office"
    | "Commercial"
    | "Retail"
    | "Warehouse"
    | "Parking"
    | "Storage"
    | "Other";
  floor: number;
  designation: string;
  sizeSqm: number;
  status: "Available" | "Occupied" | "Maintenance" | "Reserved";
  ownershipType: "Rented" | "Owned";
  rentAmount: number;
  bedrooms: number;
  bathrooms: number;
  livingRooms: number;
  amenities: string[];
  notes?: string;
}

export interface Tenant {
  id: string;
  buildingId: string;
  unitId: string;
  name: string;
  email: string;
  phone: string;
  idNumber: string;
  gender: "Male" | "Female" | "Other" | "Prefer Not to Say";
  birthDate: string;
  address: string;
  postalCode: string;
  moveInDate: string;
  moveOutDate?: string;
  status: "Pending" | "Active" | "Notice Given" | "Moved Out";
  depositPaid: number;
  depositReturned: number;
  familyMembers: { name: string; relation: string; phone: string }[];
  pets: { name: string; species: string; breed: string }[];
  emergencyContacts: { name: string; relation: string; phone: string }[];
  notes?: string;
}

export interface VisitorPass {
  id: string;
  code: string;
  buildingId: string;
  tenantId: string;
  unitNumber: string;
  visitorName: string;
  visitorPhone: string;
  purpose: "Personal Visit" | "Delivery" | "Contractor" | "Family";
  validFrom: string;
  validUntil: string;
  status: "Pending Approval" | "Approved" | "Checked In" | "Checked Out" | "Expired";
}

export interface LeaseTemplate {
  id: string;
  name: string;
  description: string;
  leaseType:
    | "Short-term Lease"
    | "Long-term Lease"
    | "Commercial Lease"
    | "Student Lease"
    | "Vacation Rental"
    | "Ownership Agreement";
  scope: "Company-wide" | "Building-specific";
  buildingId?: string;
  version: string;
  content: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  requiredClauses: string[];
  active: boolean;
}

export interface LeaseAgreement {
  id: string;
  leaseNumber: string;
  buildingId: string;
  unitId: string;
  tenantId: string;
  templateId?: string;
  type:
    | "Short-term Lease"
    | "Long-term Lease"
    | "Commercial Lease"
    | "Student Lease"
    | "Vacation Rental"
    | "Ownership Agreement";
  startDate: string;
  endDate: string;
  renewalClause: boolean;
  monthlyRent: number;
  securityDeposit: number;
  maintenanceFee: number;
  parkingFee: number;
  paymentDueDay: number;
  paymentMethod: "Bank Transfer" | "Credit Card" | "Cash" | "Other";
  maxOccupants: number;
  petsAllowed: boolean;
  smokingAllowed: boolean;
  signingMethod: "Digital Signing" | "Upload Pre-Signed PDF" | "No Signing Required";
  status: "Draft" | "Pending Signature" | "Signed" | "Active" | "Expired" | "Terminated" | "Cancelled";
  specialTerms?: string;
}

export interface TaskItem {
  id: string;
  code: string;
  buildingId: string;
  unitNumber?: string;
  title: string;
  description: string;
  type: "Maintenance" | "Inspection" | "Cleaning" | "Administrative" | "Safety" | "IT" | "Event" | "Other";
  status: "To Do" | "In Progress" | "On Hold" | "Completed" | "Cancelled";
  priority: "Low" | "Normal" | "High" | "Urgent";
  severity: "Low" | "Medium" | "High" | "Critical";
  assignedTo: string;
  dueDate: string;
}

export interface MaintenanceRequest {
  id: string;
  code: string;
  buildingId: string;
  unitNumber: string;
  tenantName: string;
  title: string;
  category: "HVAC" | "Plumbing" | "Electrical" | "Structural" | "Appliance" | "Other";
  priority: "Low" | "Normal" | "High" | "Urgent";
  status: "New" | "Triaged" | "Converted to WO" | "Resolved";
  photoUrl?: string;
  createdAt: string;
}

export interface WorkOrder {
  id: string;
  code: string;
  buildingId: string;
  unitNumber: string;
  title: string;
  assignee: string;
  priority: "Low" | "Normal" | "High" | "Urgent";
  status: "Pending" | "Approved" | "Scheduled" | "Assigned" | "In Progress" | "Completed" | "Cancelled";
  estimatedCost: number;
  scheduledDate: string;
}

export interface MaintenanceSchedule {
  id: string;
  buildingId: string;
  title: string;
  description: string;
  frequency: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Semi-Annual" | "Annual";
  interval: number;
  dayOfMonth: number;
  priority: "Low" | "Normal" | "High" | "Urgent";
  preferredTime: string;
  estimatedMinutes: number;
  nextRun: string;
}

export interface Inspection {
  id: string;
  buildingId: string;
  unitNumber?: string;
  type: "Move In" | "Move Out" | "Routine" | "Maintenance" | "Preventive" | "Compliance" | "Emergency";
  date: string;
  inspector: string;
  status: "Scheduled" | "In Progress" | "Passed" | "Action Required";
  templateName?: string;
}

export interface InspectionTemplate {
  id: string;
  name: string;
  description: string;
  appliesTo: "Unit" | "Facility" | "Both";
  active: boolean;
  items: {
    section: string;
    label: string;
    type: "Condition Rating" | "Pass/Fail" | "Text" | "Photo Required" | "Numeric";
  }[];
}

export interface PartInventoryItem {
  id: string;
  buildingId: string;
  sku: string;
  name: string;
  category: "HVAC" | "Plumbing" | "Electrical" | "Hardware" | "Consumables";
  quantity: number;
  minStock: number;
  unitCost: number;
  location: string;
}

export interface Facility {
  id: string;
  buildingId: string;
  name: string;
  description: string;
  type: "Gym" | "Meeting Room" | "Pool" | "Party Lounge" | "BBQ Area" | "Parking" | "Other";
  status: "Active" | "Inactive" | "Maintenance";
  rateAmount: number;
  ratePeriod: "Hour" | "Day" | "Week" | "Month";
  minPeople: number;
  maxPeople: number;
  minUsageMinutes: number;
  maxUsageMinutes: number;
  bufferBefore: number;
  bufferAfter: number;
  minNoticeHours: number;
  maxNoticeHours: number;
  cancellationWindowHours: number;
  cancellationFinePct: number;
  allowedFor: "Residents Only" | "Guests Only" | "Both Residents and Guests";
  requiresApproval: boolean;
  allowOverlap: boolean;
  equipment: string;
  operatingHours: OperatingHours;
}

export interface FacilityBooking {
  id: string;
  buildingId: string;
  facilityId: string;
  tenantName: string;
  unitNumber: string;
  date: string;
  timeSlot: string;
  guests: number;
  totalAmount: number;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
}

export interface CatalogService {
  id: string;
  buildingId: string;
  serviceKind: "Building Service" | "Concierge Service";
  name: string;
  nameJa?: string;
  description: string;
  category:
    | "Concierge"
    | "Housekeeping"
    | "Parking"
    | "Storage"
    | "Utility"
    | "Amenity"
    | "Maintenance"
    | "Delivery"
    | "Laundry"
    | "Transportation"
    | "Wellness"
    | "Pet Care"
    | "Other";
  providerType: "In-House" | "Third Party" | "Mixed";
  providerName?: string;
  unitTypeScope: "All Types" | "Residential" | "Office" | "Retail" | "Shop" | "Warehouse";
  ownershipTypeScope: "All Types" | "Owned" | "Rented";
  billingType: "One-Time" | "Recurring" | "Hourly Rate" | "Per Item" | "Free";
  billingFrequency?: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Semi-Annually" | "Annually";
  amount: number;
  mandatory: boolean;
  requiresApproval: boolean;
  cancellationPolicy: "End of Billing Period" | "Immediate Cancellation";
  status: "Active" | "Inactive";
  operatingHours: OperatingHours;
}

export interface ServiceRequestItem {
  id: string;
  code: string;
  buildingId: string;
  serviceId: string;
  serviceName: string;
  serviceKind: "Building Service" | "Concierge Service" | "Food Service";
  tenantId: string;
  tenantName: string;
  unitNumber: string;
  requestType: "Activation" | "Cancellation" | "On-Demand";
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: "Pending" | "Approved" | "Scheduled" | "In Progress" | "Completed" | "Cancelled";
  createdAt: string;
  notes?: string;
}

export interface FoodModifierGroup {
  nameEn: string;
  nameJa: string;
  type: "Single Select" | "Multi Select";
  required: boolean;
  options: { nameEn: string; nameJa: string; priceDelta: number; isDefault: boolean }[];
}

export interface FoodMenuItem {
  id: string;
  buildingId: string;
  nameEn: string;
  nameJa: string;
  prepTimeMinutes: number;
  categories: string[];
  dietaryTags: string[];
  basePrice: number;
  pricingType: "Fixed" | "Per Person" | "Variable";
  availability: "Available" | "Sold Out";
  ingredients: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  allergens: string[];
  modifiers: FoodModifierGroup[];
}

export interface AnnouncementItem {
  id: string;
  buildingId: string;
  title: string;
  titleJa?: string;
  content: string;
  contentJa?: string;
  targetAudience: "All Residents" | "By Unit Type" | "By Ownership Type" | "By Floor" | "Custom Units";
  type: "General" | "Maintenance" | "Event" | "Emergency" | "Policy";
  priority: "Low" | "Normal" | "High" | "Urgent";
  channels: string[];
  status: "Draft" | "Scheduled" | "Published" | "Expired" | "Archived";
  publishAt?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  buildingId: string;
  tenantId: string;
  tenantName: string;
  unitNumber: string;
  status: "Open" | "Resolved" | "Archived";
  aiHandover: boolean;
  unreadCount: number;
  updatedAt: string;
  messages: {
    id: string;
    sender: "tenant" | "admin" | "ai";
    text: string;
    timestamp: string;
  }[];
}

export interface FaqItem {
  id: string;
  buildingId: string | "all";
  category: string;
  question: string;
  answer: string;
}

export interface SurveyItem {
  id: string;
  buildingId: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  anonymous: boolean;
  status: "Draft" | "Active" | "Closed";
  responsesCount: number;
  questions: {
    text: string;
    type: "Text" | "Single Choice" | "Multiple Choice" | "Rating" | "Scale";
    required: boolean;
  }[];
}

export interface NewsArticle {
  id: string;
  buildingId: string;
  title: string;
  excerpt: string;
  content: string;
  status: "Draft" | "Published";
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  buildingId: string;
  tenantId: string;
  tenantName: string;
  unitNumber: string;
  leaseId?: string;
  mode: "With Lease" | "No Lease";
  issueDate: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  status: "Draft" | "Pending" | "Sent" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled";
  lineItems: {
    type: "Rent" | "Tax" | "Fee" | "Deposit" | "Adjustment" | "Other";
    description: string;
    amount: number;
  }[];
  notes?: string;
  internalNotes?: string;
}

export interface LibraryFile {
  id: string;
  buildingId: string;
  title: string;
  fileName: string;
  fileUrl?: string;
  category: "Picture" | "Drawing" | "Catalog" | "Contract" | "Invoice" | "Report";
  sizeKb: number;
  status: "Active" | "Archived" | "Pending";
  uploadedBy: string;
  uploadedAt: string;
  expiryDate?: string;
  visibleToTenants: boolean;
  confidential: boolean;
  tags: string[];
}

export interface UserNotification {
  id: string;
  userId: string;
  buildingId?: string;
  type: "chat" | "maintenance" | "pass" | "booking" | "service" | "invoice" | "general";
  title: string;
  body: string;
  href: string;
  threadId?: string;
  actorName?: string;
  read: boolean;
  createdAt: string;
}

export interface SystemSettingsState {
  payments: {
    defaultCurrency: "JPY" | "USD" | "SGD" | "IDR";
    lateFeeEnabled: boolean;
    lateFeePct: number;
    paymentGateway: "Stripe" | "GMO-PG" | "Manual";
    stripePublishableKey: string;
    stripeSecretKey: string;
    stripeWebhookSecret: string;
  };
  email: {
    mailDriver: "SMTP" | "Amazon SES" | "Postmark" | "Resend";
    fromAddress: string;
    fromName: string;
    smtpHost: string;
    smtpPort: string;
    smtpUsername: string;
    smtpPassword: string;
  };
  sms: {
    smsEnabled: boolean;
    smsProvider: "Twilio" | "Vonage" | "AWS SNS";
    fromNumber: string;
    twilioAccountSid: string;
    twilioAuthToken: string;
  };
  storage: {
    storageDriver: "Amazon S3" | "Cloudflare R2" | "Local";
    maxUploadSizeMb: number;
    s3Bucket: string;
    s3Region: string;
    s3AccessKey: string;
    s3SecretKey: string;
  };
  features: {
    chat: boolean;
    conciergeServices: boolean;
    foodService: boolean;
    iotIntegration: boolean;
    maintenanceRequests: boolean;
    visitorPasses: boolean;
  };
  security: {
    lockoutDurationMin: number;
    maxLoginAttempts: number;
    minPasswordLength: number;
    sessionTimeoutMin: number;
    twoFactorAuth: boolean;
  };
  localization: {
    dateFormat: "YYYY-MM-DD" | "MMM D, YYYY" | "DD/MM/YYYY";
    defaultLocale: "en" | "ja";
    supportedLocales: string[];
    timeFormat: "24-hour" | "12-hour";
    timezone: "Asia/Tokyo" | "UTC" | "America/Los_Angeles";
  };
  notifications: {
    dailyDigest: boolean;
    emailNotifications: boolean;
    maintenanceAlertEmail: string;
    pushNotifications: boolean;
    smsNotifications: boolean;
  };
  layout: {
    itemsPerPage: number;
    paginationOnTop: boolean;
    paginationOnBottom: boolean;
    showBreadcrumbs: boolean;
  };
  ai: {
    enabled: boolean;
    monthlyBudgetJpy: number;
    budgetWarningThreshold: number;
    maxPromptLength: number;
    redactPersonalData: boolean;
    analyticsReporting: boolean;
    adminDrafting: boolean;
    threadTriage: boolean;
    supportChatCopilot: boolean;
    faqHandbookQa: boolean;
    smartHomeIot: boolean;
    maintenanceIntake: boolean;
    guidedServiceOrdering: boolean;
    translation: boolean;
    voice: boolean;
  };
}

export const DEFAULT_OPERATING_HOURS: OperatingHours = {
  weekday: { open: true, start: "07:00", end: "22:00" },
  saturday: { open: true, start: "08:00", end: "21:00" },
  sunday: { open: true, start: "09:00", end: "20:00" },
  holiday: { open: false, start: "09:00", end: "18:00" },
};

export const BUILDING_AMENITIES = [
  "Elevator",
  "Swimming Pool",
  "Fitness Center",
  "24/7 Security",
  "Public WiFi",
  "CCTV",
  "Bike Storage",
  "Backup Generator",
  "Water Supply",
  "Garden",
  "Playground",
  "Community Hall",
  "Café",
  "Package Room",
];

export const UNIT_AMENITIES = [
  "Air Conditioning",
  "Heating",
  "Balcony",
  "Parking",
  "Storage",
  "Elevator",
  "Dishwasher",
  "Washing Machine",
  "Dryer",
  "Furnished",
  "Pet Friendly",
  "Internet",
  "Cable TV",
  "Security System",
];

export const FOOD_ALLERGENS: { id: string; en: string; ja: string; jpSpecific?: boolean }[] = [
  { id: "egg", en: "Egg", ja: "卵" },
  { id: "milk", en: "Milk", ja: "乳" },
  { id: "wheat", en: "Wheat", ja: "小麦" },
  { id: "peanut", en: "Peanut", ja: "落花生" },
  { id: "shrimp", en: "Shrimp", ja: "えび" },
  { id: "crab", en: "Crab", ja: "かに" },
  { id: "walnut", en: "Walnut", ja: "くるみ", jpSpecific: true },
  { id: "buckwheat", en: "Buckwheat (Soba)", ja: "そば", jpSpecific: true },
  { id: "soy", en: "Soybeans", ja: "大豆" },
  { id: "sesame", en: "Sesame", ja: "ごま" },
  { id: "almond", en: "Almond", ja: "アーモンド" },
  { id: "cashew", en: "Cashew", ja: "カシューナッツ", jpSpecific: true },
  { id: "fish", en: "Fish", ja: "魚介" },
  { id: "salmon", en: "Salmon", ja: "さけ", jpSpecific: true },
  { id: "mackerel", en: "Mackerel", ja: "さば", jpSpecific: true },
  { id: "salmon_roe", en: "Salmon Roe", ja: "いくら", jpSpecific: true },
  { id: "squid", en: "Squid", ja: "いか", jpSpecific: true },
  { id: "abalone", en: "Abalone", ja: "あわび", jpSpecific: true },
  { id: "beef", en: "Beef", ja: "牛肉", jpSpecific: true },
  { id: "chicken", en: "Chicken", ja: "鶏肉", jpSpecific: true },
  { id: "pork", en: "Pork", ja: "豚肉", jpSpecific: true },
  { id: "gelatin", en: "Gelatin", ja: "ゼラチン", jpSpecific: true },
  { id: "yam", en: "Yam", ja: "やまいも", jpSpecific: true },
  { id: "matsutake", en: "Matsutake Mushroom", ja: "まつたけ", jpSpecific: true },
  { id: "apple", en: "Apple", ja: "りんご", jpSpecific: true },
  { id: "orange", en: "Orange", ja: "オレンジ", jpSpecific: true },
  { id: "banana", en: "Banana", ja: "バナナ", jpSpecific: true },
  { id: "kiwi", en: "Kiwi", ja: "キウイフルーツ", jpSpecific: true },
  { id: "peach", en: "Peach", ja: "もも", jpSpecific: true },
  { id: "celery", en: "Celery", ja: "セロリ" },
  { id: "mustard", en: "Mustard", ja: "マスタード" },
  { id: "sulfites", en: "Sulfites", ja: "亜硫酸塩" },
];

export const LEASE_TEMPLATE_VARIABLE_GROUPS: { group: string; variables: string[] }[] = [
  {
    group: "Building Information",
    variables: [
      "{{building.name}}",
      "{{building.address}}",
      "{{building.city}}",
      "{{building.postal_code}}",
      "{{building.country}}",
      "{{building.phone}}",
      "{{building.email}}",
      "{{building.floors}}",
    ],
  },
  {
    group: "Unit Information",
    variables: [
      "{{unit.number}}",
      "{{unit.floor}}",
      "{{unit.type}}",
      "{{unit.designation}}",
      "{{unit.size_sqm}}",
      "{{unit.bedrooms}}",
      "{{unit.bathrooms}}",
      "{{unit.ownership_type}}",
    ],
  },
  {
    group: "Tenant Information",
    variables: [
      "{{tenant.full_name}}",
      "{{tenant.email}}",
      "{{tenant.phone}}",
      "{{tenant.id_number}}",
      "{{tenant.birth_date}}",
      "{{tenant.address}}",
      "{{tenant.postal_code}}",
      "{{tenant.emergency_name}}",
      "{{tenant.emergency_phone}}",
      "{{tenant.occupants_count}}",
    ],
  },
  {
    group: "Company",
    variables: [
      "{{company.name}}",
      "{{company.legal_name}}",
      "{{company.registration_no}}",
      "{{company.tax_id}}",
      "{{company.address}}",
      "{{company.city}}",
      "{{company.postal_code}}",
      "{{company.phone}}",
      "{{company.email}}",
      "{{company.website}}",
      "{{company.bank_account}}",
    ],
  },
  {
    group: "Representative",
    variables: [
      "{{representative.name}}",
      "{{representative.title}}",
      "{{representative.email}}",
      "{{representative.phone}}",
      "{{representative.license_no}}",
      "{{representative.office}}",
      "{{representative.signature_date}}",
    ],
  },
  {
    group: "Financial Terms",
    variables: [
      "{{lease.monthly_rent}}",
      "{{lease.security_deposit}}",
      "{{lease.maintenance_fee}}",
      "{{lease.parking_fee}}",
    ],
  },
  {
    group: "Important Dates",
    variables: [
      "{{lease.start_date}}",
      "{{lease.end_date}}",
      "{{lease.signed_date}}",
      "{{lease.payment_due_day}}",
      "{{lease.notice_period_days}}",
    ],
  },
  {
    group: "Custom Variables",
    variables: [
      "{{custom.pet_deposit}}",
      "{{custom.key_money}}",
      "{{custom.guarantor_name}}",
      "{{custom.guarantor_phone}}",
      "{{custom.special_clause_1}}",
      "{{custom.special_clause_2}}",
    ],
  },
];

export const INITIAL_BUILDINGS: Building[] = [
  {
    id: "bld-4",
    name: "Sunset Residences",
    slug: "sunset-residences",
    type: "Residential",
    status: "Active",
    floors: 12,
    parkingSpaces: 64,
    yearBuilt: 2021,
    description: "Luxury high-rise residences with concierge, smart dining, and panoramic skyline views.",
    address: "3-21-8 Minami-Aoyama",
    city: "Minato-ku",
    state: "Tokyo",
    postalCode: "107-0062",
    country: "Japan",
    phone: "+81 3-5550-1920",
    email: "concierge@sunset-residences.jp",
    amenities: ["Elevator", "Swimming Pool", "Fitness Center", "24/7 Security", "CCTV", "Package Room", "Café"],
    policies: {
      requireVisitorApproval: true,
      enableFamilyAccounts: true,
      petsAllowed: true,
    },
    accentGradient: "from-indigo-500/20 via-violet-500/10 to-sky-500/20",
  },
  {
    id: "bld-5",
    name: "Aoyama Park Tower",
    slug: "aoyama-park-tower",
    type: "Mixed Use",
    status: "Active",
    floors: 18,
    parkingSpaces: 92,
    yearBuilt: 2024,
    description: "Modern mixed-use residence and executive suites adjacent to Meiji Jingu Gaien.",
    address: "2-14-5 Kita-Aoyama",
    city: "Shibuya-ku",
    state: "Tokyo",
    postalCode: "150-0001",
    country: "Japan",
    phone: "+81 3-5550-8840",
    email: "ops@aoyama-tower.jp",
    amenities: ["Elevator", "Fitness Center", "24/7 Security", "Public WiFi", "Bike Storage", "Backup Generator", "Package Room"],
    policies: {
      requireVisitorApproval: true,
      enableFamilyAccounts: true,
      petsAllowed: false,
    },
    accentGradient: "from-emerald-500/20 via-teal-500/10 to-cyan-500/20",
  },
];

export const INITIAL_UNITS: Unit[] = [
  { id: "u-101", buildingId: "bld-4", unitNumber: "101", displayName: "Garden Suite", type: "Apartment", floor: 1, designation: "1LDK", sizeSqm: 54, status: "Occupied", ownershipType: "Rented", rentAmount: 220000, bedrooms: 1, bathrooms: 1, livingRooms: 1, amenities: ["Air Conditioning", "Heating", "Balcony", "Internet", "Security System"] },
  { id: "u-102", buildingId: "bld-4", unitNumber: "102", type: "Apartment", floor: 1, designation: "1LDK", sizeSqm: 52, status: "Available", ownershipType: "Rented", rentAmount: 215000, bedrooms: 1, bathrooms: 1, livingRooms: 1, amenities: ["Air Conditioning", "Internet"] },
  { id: "u-108", buildingId: "bld-4", unitNumber: "108", type: "Apartment", floor: 1, designation: "2LDK", sizeSqm: 72, status: "Occupied", ownershipType: "Rented", rentAmount: 295000, bedrooms: 2, bathrooms: 1, livingRooms: 1, amenities: ["Air Conditioning", "Balcony", "Dishwasher", "Pet Friendly"] },
  { id: "u-305", buildingId: "bld-4", unitNumber: "305", type: "Condo", floor: 3, designation: "2LDK", sizeSqm: 78, status: "Occupied", ownershipType: "Owned", rentAmount: 310000, bedrooms: 2, bathrooms: 2, livingRooms: 1, amenities: ["Air Conditioning", "Heating", "Dishwasher", "Washing Machine"] },
  { id: "u-402", buildingId: "bld-4", unitNumber: "402", displayName: "Corner Residence", type: "Apartment", floor: 4, designation: "3LDK", sizeSqm: 96, status: "Maintenance", ownershipType: "Rented", rentAmount: 420000, bedrooms: 3, bathrooms: 2, livingRooms: 1, amenities: ["Air Conditioning", "Heating", "Balcony", "Parking", "Pet Friendly"] },
  { id: "u-1001", buildingId: "bld-4", unitNumber: "1001", displayName: "Skyline Penthouse East", type: "Condo", floor: 10, designation: "3LDK", sizeSqm: 124, status: "Occupied", ownershipType: "Owned", rentAmount: 580000, bedrooms: 3, bathrooms: 2, livingRooms: 1, amenities: ["Air Conditioning", "Balcony", "Parking", "Furnished", "Security System"] },
  { id: "u-1003", buildingId: "bld-4", unitNumber: "1003", displayName: "Skyline Suite", type: "Apartment", floor: 10, designation: "2LDK", sizeSqm: 88, status: "Reserved", ownershipType: "Rented", rentAmount: 385000, bedrooms: 2, bathrooms: 2, livingRooms: 1, amenities: ["Air Conditioning", "Balcony", "Pet Friendly", "Internet"] },
  { id: "u-1008", buildingId: "bld-4", unitNumber: "1008", type: "Apartment", floor: 10, designation: "1LDK", sizeSqm: 58, status: "Available", ownershipType: "Rented", rentAmount: 260000, bedrooms: 1, bathrooms: 1, livingRooms: 1, amenities: ["Air Conditioning", "Internet"] },
  { id: "u-201", buildingId: "bld-5", unitNumber: "201", type: "Office", floor: 2, designation: "Exec Studio", sizeSqm: 85, status: "Occupied", ownershipType: "Rented", rentAmount: 450000, bedrooms: 0, bathrooms: 1, livingRooms: 0, amenities: ["Air Conditioning", "Internet", "Security System"] },
  { id: "u-202", buildingId: "bld-5", unitNumber: "202", type: "Retail", floor: 2, designation: "Gallery", sizeSqm: 110, status: "Available", ownershipType: "Rented", rentAmount: 520000, bedrooms: 0, bathrooms: 1, livingRooms: 0, amenities: ["Air Conditioning", "Security System"] },
  { id: "u-1201", buildingId: "bld-5", unitNumber: "1201", displayName: "Park View Suite", type: "Condo", floor: 12, designation: "2LDK", sizeSqm: 92, status: "Occupied", ownershipType: "Owned", rentAmount: 470000, bedrooms: 2, bathrooms: 2, livingRooms: 1, amenities: ["Air Conditioning", "Balcony", "Parking", "Dryer"] },
  { id: "u-1204", buildingId: "bld-5", unitNumber: "1204", type: "Apartment", floor: 12, designation: "1LDK", sizeSqm: 60, status: "Occupied", ownershipType: "Rented", rentAmount: 290000, bedrooms: 1, bathrooms: 1, livingRooms: 1, amenities: ["Air Conditioning", "Furnished", "Internet"] },
];

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: "ten-1",
    buildingId: "bld-4",
    unitId: "u-1003",
    name: "Miracle Berge",
    email: "miracle.berge@sunset-mail.jp",
    phone: "+81 90-4120-8831",
    idNumber: "JP-88392014",
    gender: "Female",
    birthDate: "2000-01-21",
    address: "3-21-8 Minami-Aoyama #1003, Minato-ku",
    postalCode: "107-0062",
    moveInDate: "2024-12-23",
    status: "Pending",
    depositPaid: 385000,
    depositReturned: 0,
    familyMembers: [
      { name: "Liam Berge", relation: "Spouse", phone: "+81 90-4120-8832" },
      { name: "Hana Berge", relation: "Child", phone: "—" },
    ],
    pets: [{ name: "Mochi", species: "Dog", breed: "Shiba Inu" }],
    emergencyContacts: [{ name: "Elena Berge", relation: "Sister", phone: "+81 80-2211-9044" }],
    notes: "Prefers bilingual EN/JP email notifications.",
  },
  {
    id: "ten-2",
    buildingId: "bld-4",
    unitId: "u-108",
    name: "Rylee Zulauf",
    email: "rylee.zulauf@enterprise-group.co.jp",
    phone: "+81 80-7743-2109",
    idNumber: "JP-77210944",
    gender: "Male",
    birthDate: "1991-06-14",
    address: "3-21-8 Minami-Aoyama #108, Minato-ku",
    postalCode: "107-0062",
    moveInDate: "2024-04-01",
    status: "Active",
    depositPaid: 295000,
    depositReturned: 0,
    familyMembers: [],
    pets: [{ name: "Kuro", species: "Cat", breed: "Scottish Fold" }],
    emergencyContacts: [{ name: "Marcus Zulauf", relation: "Father", phone: "+81 3-9012-3311" }],
  },
  {
    id: "ten-3",
    buildingId: "bld-4",
    unitId: "u-305",
    name: "Haruka Sato",
    email: "haruka.sato@kengo-studio.jp",
    phone: "+81 90-1182-5590",
    idNumber: "JP-55190823",
    gender: "Female",
    birthDate: "1988-11-04",
    address: "3-21-8 Minami-Aoyama #305, Minato-ku",
    postalCode: "107-0062",
    moveInDate: "2023-08-15",
    status: "Active",
    depositPaid: 310000,
    depositReturned: 0,
    familyMembers: [{ name: "Daiki Sato", relation: "Spouse", phone: "+81 90-1182-5591" }],
    pets: [],
    emergencyContacts: [{ name: "Yoko Sato", relation: "Mother", phone: "+81 3-4421-0192" }],
  },
  {
    id: "ten-4",
    buildingId: "bld-4",
    unitId: "u-101",
    name: "Bernhard Stiedemann",
    email: "bernhard.stiedemann.longaddress@globaltech.jp",
    phone: "+81 80-5592-1044",
    idNumber: "JP-66341092",
    gender: "Male",
    birthDate: "1984-03-19",
    address: "3-21-8 Minami-Aoyama #101, Minato-ku",
    postalCode: "107-0062",
    moveInDate: "2025-02-01",
    status: "Notice Given",
    depositPaid: 220000,
    depositReturned: 0,
    familyMembers: [],
    pets: [],
    emergencyContacts: [{ name: "Clara Stiedemann", relation: "Spouse", phone: "+81 80-5592-1045" }],
  },
  {
    id: "ten-5",
    buildingId: "bld-4",
    unitId: "u-1001",
    name: "Clarabelle Padberg II",
    email: "clarabelle.padberg@aoyama-capital.jp",
    phone: "+81 90-9910-4482",
    idNumber: "JP-99201411",
    gender: "Female",
    birthDate: "1979-09-28",
    address: "3-21-8 Minami-Aoyama #1001, Minato-ku",
    postalCode: "107-0062",
    moveInDate: "2022-05-01",
    status: "Active",
    depositPaid: 580000,
    depositReturned: 0,
    familyMembers: [],
    pets: [],
    emergencyContacts: [{ name: "Kenjiro Mori", relation: "Assistant", phone: "+81 3-6411-9022" }],
  },
  {
    id: "ten-6",
    buildingId: "bld-5",
    unitId: "u-1201",
    name: "Ren Takahashi",
    email: "ren.takahashi@shibuya-ventures.jp",
    phone: "+81 90-3321-7760",
    idNumber: "JP-44901233",
    gender: "Male",
    birthDate: "1990-07-09",
    address: "2-14-5 Kita-Aoyama #1201, Shibuya-ku",
    postalCode: "150-0001",
    moveInDate: "2025-01-10",
    status: "Active",
    depositPaid: 470000,
    depositReturned: 0,
    familyMembers: [],
    pets: [],
    emergencyContacts: [{ name: "Aoi Takahashi", relation: "Sister", phone: "+81 90-3321-7761" }],
  },
  {
    id: "ten-7",
    buildingId: "bld-5",
    unitId: "u-1204",
    name: "Yuki Watanabe",
    email: "yuki.watanabe@designworks.jp",
    phone: "+81 80-8834-1290",
    idNumber: "JP-33091844",
    gender: "Female",
    birthDate: "1995-12-02",
    address: "2-14-5 Kita-Aoyama #1204, Shibuya-ku",
    postalCode: "150-0001",
    moveInDate: "2025-06-01",
    status: "Active",
    depositPaid: 290000,
    depositReturned: 0,
    familyMembers: [],
    pets: [],
    emergencyContacts: [{ name: "Taro Watanabe", relation: "Father", phone: "+81 3-3400-1122" }],
  },
];

export const INITIAL_VISITOR_PASSES: VisitorPass[] = [
  { id: "vp-1", code: "VP-2612-881", buildingId: "bld-4", tenantId: "ten-2", unitNumber: "108", visitorName: "Koji Nakamura", visitorPhone: "+81 90-2211-3344", purpose: "Personal Visit", validFrom: "2026-12-19 10:00", validUntil: "2026-12-19 18:00", status: "Checked In" },
  { id: "vp-2", code: "VP-2612-882", buildingId: "bld-4", tenantId: "ten-1", unitNumber: "1003", visitorName: "Yamato Moving Crew", visitorPhone: "+81 3-5500-2211", purpose: "Contractor", validFrom: "2026-12-20 09:00", validUntil: "2026-12-20 15:00", status: "Pending Approval" },
  { id: "vp-3", code: "VP-2612-883", buildingId: "bld-4", tenantId: "ten-3", unitNumber: "305", visitorName: "Mei Tanaka", visitorPhone: "+81 80-9911-2288", purpose: "Family", validFrom: "2026-12-19 13:00", validUntil: "2026-12-21 12:00", status: "Approved" },
  { id: "vp-4", code: "VP-2612-884", buildingId: "bld-5", tenantId: "ten-6", unitNumber: "1201", visitorName: "Daikin HVAC Tech", visitorPhone: "+81 3-6700-9900", purpose: "Contractor", validFrom: "2026-12-18 14:00", validUntil: "2026-12-18 17:00", status: "Checked Out" },
];

export const INITIAL_LEASE_TEMPLATES: LeaseTemplate[] = [
  {
    id: "lt-1",
    name: "Standard Residential Lease (2-Year)",
    description: "Japanese standard fixed-term residential lease agreement with renewal option.",
    leaseType: "Long-term Lease",
    scope: "Company-wide",
    version: "2.1",
    content:
      "RESIDENTIAL LEASE AGREEMENT\n\nThis Agreement is entered into between {{company.legal_name}} (Landlord) and {{tenant.full_name}} (Tenant) for {{building.name}}, Unit {{unit.number}} ({{unit.designation}}, {{unit.size_sqm}}m²).\n\nMonthly Rent: {{lease.monthly_rent}}\nSecurity Deposit: {{lease.security_deposit}}\nTerm: {{lease.start_date}} to {{lease.end_date}}.",
    effectiveFrom: "2026-01-01",
    requiredClauses: ["Quiet hours 22:00–07:00", "30-day written move-out notice", "Mandatory fire insurance"],
    active: true,
  },
  {
    id: "lt-2",
    name: "Executive Short-Term Furnished Lease",
    description: "Flexible 3 to 11 month furnished stay contract for corporate assignees.",
    leaseType: "Short-term Lease",
    scope: "Building-specific",
    buildingId: "bld-4",
    version: "1.4",
    content:
      "SHORT-TERM FURNISHED LEASE\n\nProperty: {{building.name}}, Unit {{unit.number}}\nResident: {{tenant.full_name}} ({{tenant.email}})\nMonthly Fee: {{lease.monthly_rent}} due on day {{lease.payment_due_day}}.",
    effectiveFrom: "2026-03-01",
    requiredClauses: ["Furniture inventory checklist", "Utility cap ¥30,000/month"],
    active: true,
  },
];

export const INITIAL_LEASE_AGREEMENTS: LeaseAgreement[] = [
  {
    id: "la-1",
    leaseNumber: "LSE-2026-0014",
    buildingId: "bld-4",
    unitId: "u-108",
    tenantId: "ten-2",
    templateId: "lt-1",
    type: "Long-term Lease",
    startDate: "2025-04-01",
    endDate: "2027-03-31",
    renewalClause: true,
    monthlyRent: 295000,
    securityDeposit: 295000,
    maintenanceFee: 18000,
    parkingFee: 35000,
    paymentDueDay: 27,
    paymentMethod: "Bank Transfer",
    maxOccupants: 2,
    petsAllowed: true,
    smokingAllowed: false,
    signingMethod: "Digital Signing",
    status: "Active",
  },
  {
    id: "la-2",
    leaseNumber: "LSE-2026-0021",
    buildingId: "bld-4",
    unitId: "u-1003",
    tenantId: "ten-1",
    templateId: "lt-1",
    type: "Long-term Lease",
    startDate: "2026-12-23",
    endDate: "2028-12-22",
    renewalClause: true,
    monthlyRent: 385000,
    securityDeposit: 385000,
    maintenanceFee: 22000,
    parkingFee: 0,
    paymentDueDay: 25,
    paymentMethod: "Credit Card",
    maxOccupants: 3,
    petsAllowed: true,
    smokingAllowed: false,
    signingMethod: "Digital Signing",
    status: "Pending Signature",
  },
  {
    id: "la-3",
    leaseNumber: "LSE-2026-0025",
    buildingId: "bld-5",
    unitId: "u-1204",
    tenantId: "ten-7",
    templateId: "lt-2",
    type: "Short-term Lease",
    startDate: "2026-06-01",
    endDate: "2027-01-31",
    renewalClause: false,
    monthlyRent: 290000,
    securityDeposit: 290000,
    maintenanceFee: 15000,
    parkingFee: 0,
    paymentDueDay: 28,
    paymentMethod: "Bank Transfer",
    maxOccupants: 2,
    petsAllowed: false,
    smokingAllowed: false,
    signingMethod: "Digital Signing",
    status: "Active",
  },
];

export const INITIAL_TASKS: TaskItem[] = [
  { id: "tsk-1", code: "TSK-101", buildingId: "bld-4", unitNumber: "402", title: "Replace faulty HVAC compressor", description: "Unit 402 compressor stopped cooling; parts received in basement locker.", type: "Maintenance", status: "In Progress", priority: "Urgent", severity: "Critical", assignedTo: "Kenji Sato", dueDate: "2026-12-19" },
  { id: "tsk-2", code: "TSK-102", buildingId: "bld-4", unitNumber: "305", title: "Inspect kitchen faucet leak", description: "Tenant reported minor drip under sink cabinet.", type: "Maintenance", status: "To Do", priority: "High", severity: "Medium", assignedTo: "Taro Yamada", dueDate: "2026-12-20" },
  { id: "tsk-3", code: "TSK-103", buildingId: "bld-4", title: "Monthly fire extinguisher pressure check", description: "Floors 1–12 statutory compliance check.", type: "Safety", status: "To Do", priority: "High", severity: "High", assignedTo: "Mika Ito", dueDate: "2026-12-22" },
  { id: "tsk-4", code: "TSK-104", buildingId: "bld-4", unitNumber: "1003", title: "Pre-move-in deep clean & key coding", description: "Prepare smart lock credentials for Miracle Berge.", type: "Cleaning", status: "In Progress", priority: "Normal", severity: "Low", assignedTo: "Yumi Kato", dueDate: "2026-12-21" },
  { id: "tsk-5", code: "TSK-105", buildingId: "bld-4", title: "Upgrade lobby WiFi access point firmware", description: "Apply security patch v4.8 during off-peak window.", type: "IT", status: "On Hold", priority: "Normal", severity: "Medium", assignedTo: "Shohei Mori", dueDate: "2026-12-16" },
  { id: "tsk-6", code: "TSK-106", buildingId: "bld-4", title: "Pool water pH & chlorine calibration", description: "Weekly water safety certification.", type: "Inspection", status: "Completed", priority: "Normal", severity: "Low", assignedTo: "Kenji Sato", dueDate: "2026-12-18" },
  { id: "tsk-7", code: "TSK-107", buildingId: "bld-5", unitNumber: "201", title: "Quarterly elevator brake audit", description: "Scheduled vendor visit with Mitsubishi Electric.", type: "Safety", status: "To Do", priority: "Urgent", severity: "Critical", assignedTo: "Mika Ito", dueDate: "2026-12-23" },
  { id: "tsk-8", code: "TSK-108", buildingId: "bld-5", title: "Winter lobby decoration installation", description: "Coordinate lighting & minimalist pine arrangement.", type: "Event", status: "Completed", priority: "Low", severity: "Low", assignedTo: "Yumi Kato", dueDate: "2026-12-15" },
];

export const INITIAL_MAINTENANCE_REQUESTS: MaintenanceRequest[] = [
  { id: "mr-1", code: "REQ-401", buildingId: "bld-4", unitNumber: "402", tenantName: "Building Ops", title: "HVAC System Failure — No Airflow", category: "HVAC", priority: "Urgent", status: "Converted to WO", createdAt: "2026-12-18" },
  { id: "mr-2", code: "REQ-402", buildingId: "bld-4", unitNumber: "305", tenantName: "Haruka Sato", title: "Kitchen Sink P-Trap Slow Drip", category: "Plumbing", priority: "High", status: "Triaged", createdAt: "2026-12-19" },
  { id: "mr-3", code: "REQ-403", buildingId: "bld-5", unitNumber: "1201", tenantName: "Ren Takahashi", title: "Balcony Door Seal Draft Noise", category: "Structural", priority: "Normal", status: "New", createdAt: "2026-12-19" },
];

export const INITIAL_WORK_ORDERS: WorkOrder[] = [
  { id: "wo-1", code: "WO-2612-01", buildingId: "bld-4", unitNumber: "402", title: "Replace Daikin VRV Compressor Unit", assignee: "Kenji Sato", priority: "Urgent", status: "In Progress", estimatedCost: 85000, scheduledDate: "2026-12-19" },
  { id: "wo-2", code: "WO-2612-02", buildingId: "bld-4", unitNumber: "Hallway 6F", title: "LED Downlight Driver Replacement", assignee: "Taro Yamada", priority: "Normal", status: "Scheduled", estimatedCost: 14500, scheduledDate: "2026-12-20" },
  { id: "wo-3", code: "WO-2612-03", buildingId: "bld-5", unitNumber: "B1 Pump Room", title: "Booster Pump Pressure Valve Service", assignee: "Mika Ito", priority: "High", status: "Approved", estimatedCost: 42000, scheduledDate: "2026-12-21" },
];

export const INITIAL_SCHEDULES: MaintenanceSchedule[] = [
  { id: "sch-1", buildingId: "bld-4", title: "HVAC Air Filter Replacement", description: "Clean & replace intake filters across common corridors.", frequency: "Monthly", interval: 1, dayOfMonth: 15, priority: "Normal", preferredTime: "09:00", estimatedMinutes: 120, nextRun: "2027-01-15" },
  { id: "sch-2", buildingId: "bld-5", title: "Backup Generator Load Test", description: "30-minute full transfer switch simulation.", frequency: "Quarterly", interval: 3, dayOfMonth: 1, priority: "High", preferredTime: "10:30", estimatedMinutes: 60, nextRun: "2027-01-01" },
];

export const INITIAL_INSPECTIONS: Inspection[] = [
  { id: "ins-1", buildingId: "bld-4", unitNumber: "1003", type: "Move In", date: "2026-12-22", inspector: "Mika Ito", status: "Scheduled", templateName: "Unit Move-In Checklist" },
  { id: "ins-2", buildingId: "bld-4", type: "Compliance", date: "2026-12-15", inspector: "Kenji Sato", status: "Passed", templateName: "Fire & Life Safety Audit" },
];

export const INITIAL_INSPECTION_TEMPLATES: InspectionTemplate[] = [
  {
    id: "it-1",
    name: "Unit Move-In Checklist",
    description: "Standardized condition handover inspection for residential apartments.",
    appliesTo: "Unit",
    active: true,
    items: [
      { section: "Living Room", label: "Flooring & baseboard condition", type: "Condition Rating" },
      { section: "Kitchen", label: "Induction cooktop & exhaust hood", type: "Pass/Fail" },
      { section: "Utilities", label: "Smart meter baseline reading", type: "Numeric" },
      { section: "Handover", label: "Signed key & access card photo", type: "Photo Required" },
    ],
  },
];

export const INITIAL_PARTS: PartInventoryItem[] = [
  { id: "prt-1", buildingId: "bld-4", sku: "HVAC-FLT-M13", name: "MERV-13 HEPA Corridor Filter", category: "HVAC", quantity: 14, minStock: 10, unitCost: 4800, location: "B1 Storage Rack A2" },
  { id: "prt-2", buildingId: "bld-4", sku: "ELC-LED-18W", name: "Warm White 3000K LED Driver", category: "Electrical", quantity: 4, minStock: 8, unitCost: 3200, location: "B1 Storage Rack B1" },
  { id: "prt-3", buildingId: "bld-5", sku: "PLB-VLV-20MM", name: "Brass Shut-off Valve 20mm", category: "Plumbing", quantity: 9, minStock: 5, unitCost: 2600, location: "B2 Maintenance Room" },
];

export const INITIAL_FACILITIES: Facility[] = [
  {
    id: "fac-1",
    buildingId: "bld-4",
    name: "Skyline Meeting Room A",
    description: "Executive conference suite with 4K display, acoustic paneling, and espresso bar.",
    type: "Meeting Room",
    status: "Active",
    rateAmount: 3500,
    ratePeriod: "Hour",
    minPeople: 2,
    maxPeople: 12,
    minUsageMinutes: 60,
    maxUsageMinutes: 240,
    bufferBefore: 15,
    bufferAfter: 15,
    minNoticeHours: 2,
    maxNoticeHours: 336,
    cancellationWindowHours: 12,
    cancellationFinePct: 25,
    allowedFor: "Both Residents and Guests",
    requiresApproval: false,
    allowOverlap: false,
    equipment: "4K Display, Whiteboard, Polycom Speaker, High-Speed WiFi",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "fac-2",
    buildingId: "bld-4",
    name: "Rooftop BBQ Terrace",
    description: "Open-air gas grill deck with Tokyo Tower view and seating for private gatherings.",
    type: "BBQ Area",
    status: "Active",
    rateAmount: 8000,
    ratePeriod: "Day",
    minPeople: 2,
    maxPeople: 16,
    minUsageMinutes: 120,
    maxUsageMinutes: 300,
    bufferBefore: 30,
    bufferAfter: 30,
    minNoticeHours: 24,
    maxNoticeHours: 720,
    cancellationWindowHours: 48,
    cancellationFinePct: 50,
    allowedFor: "Residents Only",
    requiresApproval: true,
    allowOverlap: false,
    equipment: "Weber Gas Grill, Sink, Patio Heaters",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "fac-3",
    buildingId: "bld-4",
    name: "Resident Fitness Studio",
    description: "Technogym cardio, free weights, and private stretching bay.",
    type: "Gym",
    status: "Active",
    rateAmount: 0,
    ratePeriod: "Hour",
    minPeople: 1,
    maxPeople: 10,
    minUsageMinutes: 30,
    maxUsageMinutes: 120,
    bufferBefore: 0,
    bufferAfter: 15,
    minNoticeHours: 1,
    maxNoticeHours: 168,
    cancellationWindowHours: 2,
    cancellationFinePct: 0,
    allowedFor: "Residents Only",
    requiresApproval: false,
    allowOverlap: true,
    equipment: "Treadmills, Dumbbells, Peloton Bikes",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "fac-4",
    buildingId: "bld-5",
    name: "Aoyama Executive Lounge",
    description: "Quiet co-working and private evening reception lounge on 18F.",
    type: "Party Lounge",
    status: "Active",
    rateAmount: 6000,
    ratePeriod: "Hour",
    minPeople: 2,
    maxPeople: 20,
    minUsageMinutes: 60,
    maxUsageMinutes: 240,
    bufferBefore: 15,
    bufferAfter: 30,
    minNoticeHours: 12,
    maxNoticeHours: 336,
    cancellationWindowHours: 24,
    cancellationFinePct: 30,
    allowedFor: "Both Residents and Guests",
    requiresApproval: true,
    allowOverlap: false,
    equipment: "Sound System, Bar Counter, Wine Cooler",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
];

export const INITIAL_BOOKINGS: FacilityBooking[] = [
  { id: "bk-1", buildingId: "bld-4", facilityId: "fac-1", tenantName: "Rylee Zulauf", unitNumber: "108", date: "2026-12-19", timeSlot: "14:00 – 16:00", guests: 5, totalAmount: 7000, status: "Confirmed" },
  { id: "bk-2", buildingId: "bld-4", facilityId: "fac-2", tenantName: "Haruka Sato", unitNumber: "305", date: "2026-12-21", timeSlot: "17:00 – 20:00", guests: 8, totalAmount: 8000, status: "Pending" },
  { id: "bk-3", buildingId: "bld-4", facilityId: "fac-1", tenantName: "Clarabelle Padberg II", unitNumber: "1001", date: "2026-12-22", timeSlot: "10:00 – 12:00", guests: 4, totalAmount: 7000, status: "Confirmed" },
  { id: "bk-4", buildingId: "bld-5", facilityId: "fac-4", tenantName: "Ren Takahashi", unitNumber: "1201", date: "2026-12-20", timeSlot: "18:00 – 21:00", guests: 10, totalAmount: 18000, status: "Confirmed" },
];

export const INITIAL_SERVICES: CatalogService[] = [
  {
    id: "srv-1",
    buildingId: "bld-4",
    serviceKind: "Building Service",
    name: "24-Hour Concierge Access",
    nameJa: "24時間コンシェルジュ",
    description: "Full front-desk parcel handling, dry cleaning pickup, and guest reception.",
    category: "Concierge",
    providerType: "In-House",
    unitTypeScope: "All Types",
    ownershipTypeScope: "All Types",
    billingType: "Recurring",
    billingFrequency: "Monthly",
    amount: 15000,
    mandatory: true,
    requiresApproval: false,
    cancellationPolicy: "End of Billing Period",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "srv-2",
    buildingId: "bld-4",
    serviceKind: "Building Service",
    name: "Underground EV Parking Bay",
    nameJa: "地下EV駐車場",
    description: "Reserved B2 parking slot with dedicated 6kW EV charger.",
    category: "Parking",
    providerType: "In-House",
    unitTypeScope: "Residential",
    ownershipTypeScope: "All Types",
    billingType: "Recurring",
    billingFrequency: "Monthly",
    amount: 35000,
    mandatory: false,
    requiresApproval: true,
    cancellationPolicy: "End of Billing Period",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "srv-3",
    buildingId: "bld-4",
    serviceKind: "Concierge Service",
    name: "Premium Housekeeping (2 Hours)",
    nameJa: "プレミアムハウスキーピング",
    description: "Hotel-grade apartment cleaning with eco-friendly supplies.",
    category: "Housekeeping",
    providerType: "Third Party",
    providerName: "Kirei Tokyo Services",
    unitTypeScope: "Residential",
    ownershipTypeScope: "All Types",
    billingType: "One-Time",
    amount: 12000,
    mandatory: false,
    requiresApproval: true,
    cancellationPolicy: "Immediate Cancellation",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "srv-4",
    buildingId: "bld-4",
    serviceKind: "Concierge Service",
    name: "Haneda / Narita Airport Chauffeur",
    nameJa: "空港送迎ハイヤー",
    description: "Private Alphard airport transfer with flight tracking.",
    category: "Transportation",
    providerType: "Third Party",
    providerName: "Nihon Kotsu Executive",
    unitTypeScope: "All Types",
    ownershipTypeScope: "All Types",
    billingType: "One-Time",
    amount: 24000,
    mandatory: false,
    requiresApproval: true,
    cancellationPolicy: "Immediate Cancellation",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
  {
    id: "srv-5",
    buildingId: "bld-5",
    serviceKind: "Building Service",
    name: "Climate-Controlled Trunk Room",
    nameJa: "空調付きトランクルーム",
    description: "4m² basement storage locker with smart card access.",
    category: "Storage",
    providerType: "In-House",
    unitTypeScope: "All Types",
    ownershipTypeScope: "All Types",
    billingType: "Recurring",
    billingFrequency: "Monthly",
    amount: 11000,
    mandatory: false,
    requiresApproval: false,
    cancellationPolicy: "End of Billing Period",
    status: "Active",
    operatingHours: DEFAULT_OPERATING_HOURS,
  },
];

export const INITIAL_SERVICE_REQUESTS: ServiceRequestItem[] = [
  { id: "sr-1", code: "SRQ-1041", buildingId: "bld-4", serviceId: "srv-3", serviceName: "Premium Housekeeping (2 Hours)", serviceKind: "Concierge Service", tenantId: "ten-2", tenantName: "Rylee Zulauf", unitNumber: "108", requestType: "On-Demand", quantity: 1, unitPrice: 12000, totalAmount: 12000, status: "Scheduled", createdAt: "2026-12-19", notes: "Focus on kitchen and balcony glass." },
  { id: "sr-2", code: "SRQ-1042", buildingId: "bld-4", serviceId: "srv-2", serviceName: "Underground EV Parking Bay", serviceKind: "Building Service", tenantId: "ten-5", tenantName: "Clarabelle Padberg II", unitNumber: "1001", requestType: "Activation", quantity: 1, unitPrice: 35000, totalAmount: 35000, status: "Pending", createdAt: "2026-12-19", notes: "Porsche Taycan license plate Minato 330." },
  { id: "sr-3", code: "SRQ-1043", buildingId: "bld-5", serviceId: "srv-5", serviceName: "Climate-Controlled Trunk Room", serviceKind: "Building Service", tenantId: "ten-6", tenantName: "Ren Takahashi", unitNumber: "1201", requestType: "Activation", quantity: 1, unitPrice: 11000, totalAmount: 11000, status: "Approved", createdAt: "2026-12-18" },
];

export const INITIAL_FOOD_ITEMS: FoodMenuItem[] = [
  {
    id: "fd-1",
    buildingId: "bld-4",
    nameEn: "Japanese Breakfast Set",
    nameJa: "和朝食セット",
    prepTimeMinutes: 15,
    categories: ["Breakfast"],
    dietaryTags: ["Pescatarian"],
    basePrice: 1850,
    pricingType: "Fixed",
    availability: "Available",
    ingredients: "Grilled salmon, Koshihikari rice, red miso soup, tamagoyaki, seasonal pickles.",
    calories: 540,
    protein: 32,
    carbs: 64,
    fat: 14,
    allergens: ["salmon", "soy", "egg"],
    modifiers: [
      {
        nameEn: "Rice Portion",
        nameJa: "ご飯の量",
        type: "Single Select",
        required: true,
        options: [
          { nameEn: "Regular", nameJa: "普通", priceDelta: 0, isDefault: true },
          { nameEn: "Large", nameJa: "大盛り", priceDelta: 150, isDefault: false },
        ],
      },
    ],
  },
  {
    id: "fd-2",
    buildingId: "bld-4",
    nameEn: "Chicken Katsu Set",
    nameJa: "チキンカツ定食",
    prepTimeMinutes: 20,
    categories: ["Lunch Sets", "Dinner"],
    dietaryTags: [],
    basePrice: 1980,
    pricingType: "Fixed",
    availability: "Available",
    ingredients: "Free-range chicken breast, panko breadcrumbs, shredded cabbage, house tonkatsu sauce.",
    calories: 780,
    protein: 44,
    carbs: 72,
    fat: 31,
    allergens: ["wheat", "egg", "chicken", "soy"],
    modifiers: [],
  },
  {
    id: "fd-3",
    buildingId: "bld-4",
    nameEn: "Matcha Ceremonial Green Tea",
    nameJa: "宇治抹茶グリーンティー",
    prepTimeMinutes: 5,
    categories: ["Drinks"],
    dietaryTags: ["Vegan", "Gluten Free", "Dairy Free"],
    basePrice: 650,
    pricingType: "Fixed",
    availability: "Available",
    ingredients: "First-harvest Uji matcha whisked to order.",
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    allergens: [],
    modifiers: [
      {
        nameEn: "Temperature",
        nameJa: "温度",
        type: "Single Select",
        required: true,
        options: [
          { nameEn: "Hot", nameJa: "ホット", priceDelta: 0, isDefault: true },
          { nameEn: "Iced", nameJa: "アイス", priceDelta: 0, isDefault: false },
        ],
      },
    ],
  },
  {
    id: "fd-4",
    buildingId: "bld-5",
    nameEn: "Tofu & Avocado Poke Bowl",
    nameJa: "豆腐とアボカドのポキボウル",
    prepTimeMinutes: 12,
    categories: ["Rice Bowls", "Salads"],
    dietaryTags: ["Vegan", "Dairy Free"],
    basePrice: 1650,
    pricingType: "Fixed",
    availability: "Sold Out",
    ingredients: "Organic silken tofu, Hass avocado, brown rice, edamame, sesame ponzu.",
    calories: 490,
    protein: 21,
    carbs: 58,
    fat: 19,
    allergens: ["soy", "sesame"],
    modifiers: [],
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  { id: "ann-1", buildingId: "bld-4", title: "Scheduled Elevator Inspection — East Bank", titleJa: "東側エレベーター定期点検のお知らせ", content: "East bank elevators will undergo statutory safety maintenance on Dec 23 from 10:00 to 12:00. West elevators remain fully operational.", targetAudience: "All Residents", type: "Maintenance", priority: "High", channels: ["Portal", "Email", "Push Notification"], status: "Published", publishAt: "2026-12-18 09:00", createdAt: "2026-12-18" },
  { id: "ann-2", buildingId: "bld-4", title: "Year-End Garbage Collection Schedule", titleJa: "年末年始のゴミ収集スケジュール", content: "Please note modified burnable and recyclable collection dates between Dec 29 and Jan 3.", targetAudience: "All Residents", type: "General", priority: "Normal", channels: ["Portal", "Email"], status: "Scheduled", publishAt: "2026-12-22 08:00", createdAt: "2026-12-17" },
  { id: "ann-3", buildingId: "bld-5", title: "Executive Lounge Private Reception", titleJa: "18Fラウンジ貸切のお知らせ", content: "18F Executive Lounge is reserved on Dec 20 from 18:00 to 21:00.", targetAudience: "All Residents", type: "Event", priority: "Low", channels: ["Portal"], status: "Published", createdAt: "2026-12-19" },
];

export const INITIAL_CHATS: ChatThread[] = [
  {
    id: "ch-1",
    buildingId: "bld-4",
    tenantId: "ten-2",
    tenantName: "Rylee Zulauf",
    unitNumber: "108",
    status: "Open",
    aiHandover: true,
    unreadCount: 2,
    updatedAt: "10m ago",
    messages: [
      { id: "m1", sender: "tenant", text: "Hi, can I order the Japanese Breakfast Set for 8am tomorrow and also confirm my parking access?", timestamp: "07:18" },
      { id: "m2", sender: "ai", text: "**Mains & Sets:** * **Japanese Breakfast Set** (¥1,850) is available from 07:00. Handing over to concierge for parking confirmation.", timestamp: "07:19" },
      { id: "m3", sender: "tenant", text: "Thanks! Please confirm if Bay B2-14 is active.", timestamp: "07:22" },
    ],
  },
  {
    id: "ch-2",
    buildingId: "bld-4",
    tenantId: "ten-1",
    tenantName: "Miracle Berge",
    unitNumber: "1003",
    status: "Open",
    aiHandover: false,
    unreadCount: 1,
    updatedAt: "42m ago",
    messages: [
      { id: "m4", sender: "tenant", text: "Hello! Our moving truck arrives Dec 20 at 9am. Has our visitor pass been approved?", timestamp: "06:50" },
    ],
  },
  {
    id: "ch-3",
    buildingId: "bld-5",
    tenantId: "ten-6",
    tenantName: "Ren Takahashi",
    unitNumber: "1201",
    status: "Resolved",
    aiHandover: false,
    unreadCount: 0,
    updatedAt: "Yesterday",
    messages: [
      { id: "m5", sender: "tenant", text: "Thank you for confirming the Executive Lounge reservation.", timestamp: "Yesterday" },
      { id: "m6", sender: "admin", text: "Our pleasure, Ren! Everything is set for 18:00 tomorrow.", timestamp: "Yesterday" },
    ],
  },
];

export const INITIAL_FAQS: FaqItem[] = [
  { id: "faq-1", buildingId: "bld-4", category: "Policies & Rules", question: "What are the garbage collection days?", answer: "Burnable waste is collected Monday and Thursday before 08:30; recyclables on Wednesday. The B1 trash room is accessible 24/7 with your resident keycard." },
  { id: "faq-2", buildingId: "bld-4", category: "Move-In & Move-Out", question: "How do I reserve the service elevator for moving?", answer: "Submit a Visitor Pass for your moving contractor at least 48 hours prior so front desk can install protective elevator padding." },
  { id: "faq-3", buildingId: "all", category: "Building Amenities", question: "Can guests use the Fitness Studio?", answer: "The Fitness Studio is reserved exclusively for registered residents. Guests may use the Meeting Room and Party Lounge when accompanied by a resident." },
];

export const INITIAL_SURVEYS: SurveyItem[] = [
  {
    id: "sur-1",
    buildingId: "bld-4",
    title: "Q4 Resident Satisfaction & Dining Feedback",
    description: "Help us improve Smart Menu offerings and concierge response times for 2027.",
    startsAt: "2026-12-01",
    endsAt: "2026-12-31",
    anonymous: true,
    status: "Active",
    responsesCount: 28,
    questions: [
      { text: "How satisfied are you with front-desk concierge responsiveness?", type: "Rating", required: true },
      { text: "Which new Smart Menu category would you like to see?", type: "Single Choice", required: false },
    ],
  },
  {
    id: "sur-2",
    buildingId: "bld-5",
    title: "EV Charging Expansion Poll",
    description: "Gauge demand for additional 6kW chargers on B2.",
    startsAt: "2026-12-15",
    endsAt: "2027-01-15",
    anonymous: false,
    status: "Draft",
    responsesCount: 0,
    questions: [{ text: "Do you currently own or plan to lease an EV in 2027?", type: "Single Choice", required: true }],
  },
];

export const INITIAL_NEWS: NewsArticle[] = [
  { id: "nw-1", buildingId: "bld-4", title: "Introducing Seasonal Uji Matcha & Winter Bento Menu", excerpt: "Our culinary team has partnered with Kyoto growers for a limited winter dining collection.", content: "Available daily from 07:00 to 21:00 directly through the Sora resident portal.", status: "Published", createdAt: "2026-12-15" },
  { id: "nw-2", buildingId: "bld-5", title: "Aoyama Park Tower Achieves CASBEE Rank S Certification", excerpt: "Recognized for top-tier energy efficiency and smart HVAC automation.", content: "Through AI-assisted HVAC optimization, common area energy consumption dropped 18% YoY.", status: "Published", createdAt: "2026-12-10" },
];

export const INITIAL_INVOICES: InvoiceItem[] = [
  {
    id: "inv-1",
    invoiceNumber: "INV-2026-1201",
    buildingId: "bld-4",
    tenantId: "ten-2",
    tenantName: "Rylee Zulauf",
    unitNumber: "108",
    leaseId: "la-1",
    mode: "With Lease",
    issueDate: "2026-12-01",
    dueDate: "2026-12-27",
    periodStart: "2026-12-01",
    periodEnd: "2026-12-31",
    status: "Paid",
    lineItems: [
      { type: "Rent", description: "Monthly Rent — Unit 108", amount: 295000 },
      { type: "Fee", description: "Building Maintenance & Concierge", amount: 18000 },
      { type: "Fee", description: "Underground EV Parking Bay", amount: 35000 },
    ],
  },
  {
    id: "inv-2",
    invoiceNumber: "INV-2026-1202",
    buildingId: "bld-4",
    tenantId: "ten-1",
    tenantName: "Miracle Berge",
    unitNumber: "1003",
    leaseId: "la-2",
    mode: "With Lease",
    issueDate: "2026-12-10",
    dueDate: "2026-12-25",
    periodStart: "2026-12-23",
    periodEnd: "2027-01-22",
    status: "Sent",
    lineItems: [
      { type: "Rent", description: "First Month Rent — Unit 1003", amount: 385000 },
      { type: "Deposit", description: "Refundable Security Deposit", amount: 385000 },
    ],
  },
  {
    id: "inv-3",
    invoiceNumber: "INV-2026-1118",
    buildingId: "bld-4",
    tenantId: "ten-4",
    tenantName: "Bernhard Stiedemann",
    unitNumber: "101",
    mode: "No Lease",
    issueDate: "2026-11-15",
    dueDate: "2026-12-05",
    periodStart: "2026-11-01",
    periodEnd: "2026-11-30",
    status: "Overdue",
    lineItems: [
      { type: "Fee", description: "Facility Booking & Housekeeping Charges", amount: 24000 },
    ],
  },
  {
    id: "inv-4",
    invoiceNumber: "INV-2026-1205",
    buildingId: "bld-5",
    tenantId: "ten-7",
    tenantName: "Yuki Watanabe",
    unitNumber: "1204",
    leaseId: "la-3",
    mode: "With Lease",
    issueDate: "2026-12-01",
    dueDate: "2026-12-28",
    periodStart: "2026-12-01",
    periodEnd: "2026-12-31",
    status: "Paid",
    lineItems: [
      { type: "Rent", description: "Monthly Rent — Unit 1204", amount: 290000 },
      { type: "Fee", description: "Building Maintenance Fee", amount: 15000 },
    ],
  },
];

export const INITIAL_FILES: LibraryFile[] = [
  { id: "fl-1", buildingId: "bld-4", title: "Sunset Residences Architectural Exterior", fileName: "sunset_exterior_2026.webp", category: "Picture", sizeKb: 428, status: "Active", uploadedBy: "Kenji Takahashi", uploadedAt: "2026-11-12", visibleToTenants: true, confidential: false, tags: ["exterior", "marketing"] },
  { id: "fl-2", buildingId: "bld-4", title: "Floor 1–12 Fire Evacuation Blueprint", fileName: "fire_evac_plan_v3.pdf", category: "Drawing", sizeKb: 1840, status: "Active", uploadedBy: "Mika Ito", uploadedAt: "2026-10-05", expiryDate: "2027-01-10", visibleToTenants: true, confidential: false, tags: ["safety", "compliance"] },
  { id: "fl-3", buildingId: "bld-5", title: "Aoyama Tower Master Maintenance Contract", fileName: "mitsubishi_elevator_sla_2026.pdf", category: "Contract", sizeKb: 960, status: "Active", uploadedBy: "Kenji Takahashi", uploadedAt: "2026-09-20", expiryDate: "2026-12-30", visibleToTenants: false, confidential: true, tags: ["vendor", "sla"] },
];

export const INITIAL_SETTINGS: SystemSettingsState = {
  payments: {
    defaultCurrency: "JPY",
    lateFeeEnabled: true,
    lateFeePct: 5,
    paymentGateway: "Stripe",
    stripePublishableKey: "pk_test_51SoraBMS9x2K00a1",
    stripeSecretKey: "sk_test_••••••••••••••••••••",
    stripeWebhookSecret: "whsec_••••••••••••••••",
  },
  email: {
    mailDriver: "SMTP",
    fromAddress: "noreply@sora-bms.jp",
    fromName: "Sora BMS Operations",
    smtpHost: "smtp.postmarkapp.com",
    smtpPort: "587",
    smtpUsername: "sora_prod_smtp",
    smtpPassword: "••••••••••••",
  },
  sms: {
    smsEnabled: true,
    smsProvider: "Twilio",
    fromNumber: "+81355501920",
    twilioAccountSid: "AC9182039481029384",
    twilioAuthToken: "••••••••••••••••••••",
  },
  storage: {
    storageDriver: "Amazon S3",
    maxUploadSizeMb: 100,
    s3Bucket: "sora-bms-assets-apne1",
    s3Region: "ap-northeast-1",
    s3AccessKey: "AKIA••••••••••••",
    s3SecretKey: "••••••••••••••••••••",
  },
  features: {
    chat: true,
    conciergeServices: true,
    foodService: true,
    iotIntegration: false,
    maintenanceRequests: true,
    visitorPasses: true,
  },
  security: {
    lockoutDurationMin: 15,
    maxLoginAttempts: 5,
    minPasswordLength: 10,
    sessionTimeoutMin: 480,
    twoFactorAuth: true,
  },
  localization: {
    dateFormat: "MMM D, YYYY",
    defaultLocale: "en",
    supportedLocales: ["en", "ja"],
    timeFormat: "24-hour",
    timezone: "Asia/Tokyo",
  },
  notifications: {
    dailyDigest: true,
    emailNotifications: true,
    maintenanceAlertEmail: "ops-alerts@sora-bms.jp",
    pushNotifications: true,
    smsNotifications: false,
  },
  layout: {
    itemsPerPage: 12,
    paginationOnTop: false,
    paginationOnBottom: true,
    showBreadcrumbs: true,
  },
  ai: {
    enabled: true,
    monthlyBudgetJpy: 50000,
    budgetWarningThreshold: 0.8,
    maxPromptLength: 8000,
    redactPersonalData: true,
    analyticsReporting: true,
    adminDrafting: true,
    threadTriage: true,
    supportChatCopilot: true,
    faqHandbookQa: true,
    smartHomeIot: false,
    maintenanceIntake: true,
    guidedServiceOrdering: true,
    translation: true,
    voice: false,
  },
};
