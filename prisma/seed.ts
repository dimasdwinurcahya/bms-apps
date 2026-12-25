import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BOOKINGS,
  INITIAL_BUILDINGS,
  INITIAL_CHATS,
  INITIAL_FACILITIES,
  INITIAL_FAQS,
  INITIAL_FILES,
  INITIAL_FOOD_ITEMS,
  INITIAL_INSPECTIONS,
  INITIAL_INSPECTION_TEMPLATES,
  INITIAL_INVOICES,
  INITIAL_LEASE_AGREEMENTS,
  INITIAL_LEASE_TEMPLATES,
  INITIAL_MAINTENANCE_REQUESTS,
  INITIAL_NEWS,
  INITIAL_PARTS,
  INITIAL_SCHEDULES,
  INITIAL_SERVICE_REQUESTS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
  INITIAL_SURVEYS,
  INITIAL_TASKS,
  INITIAL_TENANTS,
  INITIAL_UNITS,
  INITIAL_VISITOR_PASSES,
  INITIAL_WORK_ORDERS,
} from "../src/lib/mock-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Sora BMS database...");

  // 1. Seed 4 Multi-Role Demo Users (all password = "password", hashed with bcrypt)
  const passwordHash = await bcrypt.hash("password", 10);
  const demoUsers = [
    {
      id: "usr-superadmin",
      email: "superadmin@sora-bms.com",
      name: "Kenji Takahashi",
      role: "SUPER_ADMIN",
      avatarInitials: "KT",
      assignedBuildingId: null,
      tenantId: null,
    },
    {
      id: "usr-manager",
      email: "manager@sora-bms.com",
      name: "Aiko Tanaka",
      role: "BUILDING_MANAGER",
      avatarInitials: "AT",
      assignedBuildingId: "bld-4",
      tenantId: null,
    },
    {
      id: "usr-staff",
      email: "staff@sora-bms.com",
      name: "Yumi Kato",
      role: "OPS_STAFF",
      avatarInitials: "YK",
      assignedBuildingId: "bld-4",
      tenantId: null,
    },
    {
      id: "usr-tenant",
      email: "tenant@sora-bms.com",
      name: "Rylee Zulauf",
      role: "TENANT",
      avatarInitials: "RZ",
      assignedBuildingId: "bld-4",
      tenantId: "ten-2",
    },
    // Alias for original test email so admin@sora-bms.com also works seamlessly
    {
      id: "usr-admin-alias",
      email: "admin@sora-bms.com",
      name: "Kenji Takahashi",
      role: "SUPER_ADMIN",
      avatarInitials: "KT",
      assignedBuildingId: null,
      tenantId: null,
    },
  ];

  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { ...u, passwordHash },
      create: { ...u, passwordHash },
    });
  }

  // 2. Buildings
  for (const b of INITIAL_BUILDINGS) {
    await prisma.building.upsert({
      where: { id: b.id },
      update: {},
      create: {
        id: b.id,
        name: b.name,
        slug: b.slug,
        type: b.type,
        status: b.status,
        floors: b.floors,
        parkingSpaces: b.parkingSpaces,
        yearBuilt: b.yearBuilt,
        description: b.description,
        address: b.address,
        city: b.city,
        state: b.state,
        postalCode: b.postalCode,
        country: b.country,
        phone: b.phone,
        email: b.email,
        amenitiesJson: JSON.stringify(b.amenities),
        policiesJson: JSON.stringify(b.policies),
        accentGradient: b.accentGradient,
      },
    });
  }

  // 3. Units
  for (const u of INITIAL_UNITS) {
    await prisma.unit.upsert({
      where: { id: u.id },
      update: {},
      create: {
        id: u.id,
        buildingId: u.buildingId,
        unitNumber: u.unitNumber,
        displayName: u.displayName ?? null,
        type: u.type,
        floor: u.floor,
        designation: u.designation,
        sizeSqm: u.sizeSqm,
        status: u.status,
        ownershipType: u.ownershipType,
        rentAmount: u.rentAmount,
        bedrooms: u.bedrooms,
        bathrooms: u.bathrooms,
        livingRooms: u.livingRooms,
        amenitiesJson: JSON.stringify(u.amenities),
        notes: u.notes ?? null,
      },
    });
  }

  // 4. Tenants
  for (const t of INITIAL_TENANTS) {
    await prisma.tenant.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        buildingId: t.buildingId,
        unitId: t.unitId,
        name: t.name,
        email: t.email,
        phone: t.phone,
        idNumber: t.idNumber,
        gender: t.gender,
        birthDate: t.birthDate,
        address: t.address,
        postalCode: t.postalCode,
        moveInDate: t.moveInDate,
        moveOutDate: t.moveOutDate ?? null,
        status: t.status,
        depositPaid: t.depositPaid,
        depositReturned: t.depositReturned,
        familyMembersJson: JSON.stringify(t.familyMembers),
        petsJson: JSON.stringify(t.pets),
        emergencyContactsJson: JSON.stringify(t.emergencyContacts),
        notes: t.notes ?? null,
      },
    });
  }

  // 5. Visitor Passes
  for (const v of INITIAL_VISITOR_PASSES) {
    await prisma.visitorPass.upsert({ where: { id: v.id }, update: {}, create: v });
  }

  // 6. Lease Templates & Agreements
  for (const lt of INITIAL_LEASE_TEMPLATES) {
    await prisma.leaseTemplate.upsert({
      where: { id: lt.id },
      update: {},
      create: {
        id: lt.id,
        name: lt.name,
        description: lt.description,
        leaseType: lt.leaseType,
        scope: lt.scope,
        buildingId: lt.buildingId ?? null,
        version: lt.version,
        content: lt.content,
        effectiveFrom: lt.effectiveFrom,
        effectiveUntil: lt.effectiveUntil ?? null,
        requiredClausesJson: JSON.stringify(lt.requiredClauses),
        active: lt.active,
      },
    });
  }
  for (const la of INITIAL_LEASE_AGREEMENTS) {
    await prisma.leaseAgreement.upsert({
      where: { id: la.id },
      update: {},
      create: { ...la, templateId: la.templateId ?? null, specialTerms: la.specialTerms ?? null },
    });
  }

  // 7. Tasks & Maintenance
  for (const tk of INITIAL_TASKS) {
    await prisma.taskItem.upsert({
      where: { id: tk.id },
      update: {},
      create: { ...tk, unitNumber: tk.unitNumber ?? null },
    });
  }
  for (const mr of INITIAL_MAINTENANCE_REQUESTS) {
    await prisma.maintenanceRequest.upsert({ where: { id: mr.id }, update: {}, create: mr });
  }
  for (const wo of INITIAL_WORK_ORDERS) {
    await prisma.workOrder.upsert({ where: { id: wo.id }, update: {}, create: wo });
  }
  for (const sc of INITIAL_SCHEDULES) {
    await prisma.maintenanceSchedule.upsert({ where: { id: sc.id }, update: {}, create: sc });
  }
  for (const ins of INITIAL_INSPECTIONS) {
    await prisma.inspection.upsert({
      where: { id: ins.id },
      update: {},
      create: { ...ins, unitNumber: ins.unitNumber ?? null, templateName: ins.templateName ?? null },
    });
  }
  for (const it of INITIAL_INSPECTION_TEMPLATES) {
    await prisma.inspectionTemplate.upsert({
      where: { id: it.id },
      update: {},
      create: {
        id: it.id,
        name: it.name,
        description: it.description,
        appliesTo: it.appliesTo,
        active: it.active,
        itemsJson: JSON.stringify(it.items),
      },
    });
  }
  for (const p of INITIAL_PARTS) {
    await prisma.partInventoryItem.upsert({ where: { id: p.id }, update: {}, create: p });
  }

  // 8. Facilities, Bookings, Services, Service Requests, Food Service
  for (const f of INITIAL_FACILITIES) {
    const { operatingHours, ...rest } = f;
    await prisma.facility.upsert({
      where: { id: f.id },
      update: {},
      create: { ...rest, operatingHoursJson: JSON.stringify(operatingHours) },
    });
  }
  for (const bk of INITIAL_BOOKINGS) {
    await prisma.facilityBooking.upsert({ where: { id: bk.id }, update: {}, create: bk });
  }
  for (const s of INITIAL_SERVICES) {
    const { operatingHours, ...rest } = s;
    await prisma.catalogService.upsert({
      where: { id: s.id },
      update: {},
      create: {
        ...rest,
        nameJa: s.nameJa ?? null,
        providerName: s.providerName ?? null,
        billingFrequency: s.billingFrequency ?? null,
        operatingHoursJson: JSON.stringify(operatingHours),
      },
    });
  }
  for (const sr of INITIAL_SERVICE_REQUESTS) {
    await prisma.serviceRequestItem.upsert({
      where: { id: sr.id },
      update: {},
      create: { ...sr, notes: sr.notes ?? null },
    });
  }
  for (const fd of INITIAL_FOOD_ITEMS) {
    await prisma.foodMenuItem.upsert({
      where: { id: fd.id },
      update: {},
      create: {
        id: fd.id,
        buildingId: fd.buildingId,
        nameEn: fd.nameEn,
        nameJa: fd.nameJa,
        prepTimeMinutes: fd.prepTimeMinutes,
        categoriesJson: JSON.stringify(fd.categories),
        dietaryTagsJson: JSON.stringify(fd.dietaryTags),
        basePrice: fd.basePrice,
        pricingType: fd.pricingType,
        availability: fd.availability,
        ingredients: fd.ingredients,
        calories: fd.calories,
        protein: fd.protein,
        carbs: fd.carbs,
        fat: fd.fat,
        allergensJson: JSON.stringify(fd.allergens),
        modifiersJson: JSON.stringify(fd.modifiers),
      },
    });
  }

  // 9. Communications (Announcements, Chats, FAQs, Surveys, News)
  for (const a of INITIAL_ANNOUNCEMENTS) {
    await prisma.announcementItem.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        buildingId: a.buildingId,
        title: a.title,
        titleJa: a.titleJa ?? null,
        content: a.content,
        contentJa: a.contentJa ?? null,
        targetAudience: a.targetAudience,
        type: a.type,
        priority: a.priority,
        channelsJson: JSON.stringify(a.channels),
        status: a.status,
        publishAt: a.publishAt ?? null,
        expiresAt: a.expiresAt ?? null,
        createdAt: a.createdAt,
      },
    });
  }
  for (const ch of INITIAL_CHATS) {
    await prisma.chatThread.upsert({
      where: { id: ch.id },
      update: {},
      create: {
        id: ch.id,
        buildingId: ch.buildingId,
        tenantId: ch.tenantId,
        tenantName: ch.tenantName,
        unitNumber: ch.unitNumber,
        status: ch.status,
        aiHandover: ch.aiHandover,
        unreadCount: ch.unreadCount,
        updatedAt: ch.updatedAt,
      },
    });
    for (const m of ch.messages) {
      await prisma.chatMessage.upsert({
        where: { id: m.id },
        update: {},
        create: {
          id: m.id,
          threadId: ch.id,
          sender: m.sender,
          text: m.text,
          timestamp: m.timestamp,
        },
      });
    }
  }
  for (const fq of INITIAL_FAQS) {
    await prisma.faqItem.upsert({ where: { id: fq.id }, update: {}, create: fq });
  }
  for (const sur of INITIAL_SURVEYS) {
    await prisma.surveyItem.upsert({
      where: { id: sur.id },
      update: {},
      create: {
        id: sur.id,
        buildingId: sur.buildingId,
        title: sur.title,
        description: sur.description,
        startsAt: sur.startsAt,
        endsAt: sur.endsAt,
        anonymous: sur.anonymous,
        status: sur.status,
        responsesCount: sur.responsesCount,
        questionsJson: JSON.stringify(sur.questions),
      },
    });
  }
  for (const nw of INITIAL_NEWS) {
    await prisma.newsArticle.upsert({ where: { id: nw.id }, update: {}, create: nw });
  }

  // 10. Invoices, Files & Global Settings
  for (const inv of INITIAL_INVOICES) {
    await prisma.invoiceItem.upsert({
      where: { id: inv.id },
      update: {},
      create: {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        buildingId: inv.buildingId,
        tenantId: inv.tenantId,
        tenantName: inv.tenantName,
        unitNumber: inv.unitNumber,
        leaseId: inv.leaseId ?? null,
        mode: inv.mode,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        periodStart: inv.periodStart,
        periodEnd: inv.periodEnd,
        status: inv.status,
        lineItemsJson: JSON.stringify(inv.lineItems),
        notes: inv.notes ?? null,
        internalNotes: inv.internalNotes ?? null,
      },
    });
  }
  for (const fl of INITIAL_FILES) {
    await prisma.libraryFile.upsert({
      where: { id: fl.id },
      update: {},
      create: {
        id: fl.id,
        buildingId: fl.buildingId,
        title: fl.title,
        fileName: fl.fileName,
        category: fl.category,
        sizeKb: fl.sizeKb,
        status: fl.status,
        uploadedBy: fl.uploadedBy,
        uploadedAt: fl.uploadedAt,
        expiryDate: fl.expiryDate ?? null,
        visibleToTenants: fl.visibleToTenants,
        confidential: fl.confidential,
        tagsJson: JSON.stringify(fl.tags),
      },
    });
  }
  await prisma.systemSetting.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      payloadJson: JSON.stringify(INITIAL_SETTINGS),
    },
  });

  console.log("Database seed complete (4 roles + all 26 relational tables populated)!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
