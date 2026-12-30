import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { canMutateResource } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { fanOutNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/* eslint-disable @typescript-eslint/no-explicit-any */
function jsonStr(val: unknown, fallback: unknown): string {
  return JSON.stringify(val ?? fallback);
}

function parseTimeSlotRange(slot: string): [number, number] | null {
  const match = String(slot ?? "").match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  return [start, end];
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { resource } = await context.params;
    if (!canMutateResource(user.role, resource, "POST")) {
      return NextResponse.json({ error: "Forbidden for your role" }, { status: 403 });
    }

    const body = await request.json();

    // Enforce building scope for non-Super Admin users
    if (user.assignedBuildingId && body.buildingId && body.buildingId !== user.assignedBuildingId) {
      if (resource !== "faqs" || body.buildingId !== "all") {
        return NextResponse.json({ error: "Out of assigned building scope" }, { status: 403 });
      }
    }

    switch (resource) {
      case "buildings": {
        const created = await prisma.building.create({
          data: {
            id: body.id,
            name: body.name,
            slug: body.slug || `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
            type: body.type,
            status: body.status,
            floors: Number(body.floors ?? 1),
            parkingSpaces: Number(body.parkingSpaces ?? 0),
            yearBuilt: Number(body.yearBuilt ?? 2025),
            description: body.description ?? "",
            address: body.address ?? "",
            city: body.city ?? "",
            state: body.state ?? "",
            postalCode: body.postalCode ?? "",
            country: body.country ?? "Japan",
            phone: body.phone ?? "",
            email: body.email ?? "",
            amenitiesJson: jsonStr(body.amenities, []),
            policiesJson: jsonStr(body.policies, {
              requireVisitorApproval: true,
              enableFamilyAccounts: true,
              petsAllowed: false,
            }),
            accentGradient: body.accentGradient ?? "from-blue-600/20 to-indigo-500/5",
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "units": {
        const created = await prisma.unit.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            unitNumber: body.unitNumber,
            displayName: body.displayName ?? null,
            type: body.type,
            floor: Number(body.floor ?? 1),
            designation: body.designation ?? "",
            sizeSqm: Number(body.sizeSqm ?? 50),
            status: body.status ?? "Available",
            ownershipType: body.ownershipType ?? "Rented",
            rentAmount: Number(body.rentAmount ?? 0),
            bedrooms: Number(body.bedrooms ?? 1),
            bathrooms: Number(body.bathrooms ?? 1),
            livingRooms: Number(body.livingRooms ?? 1),
            amenitiesJson: jsonStr(body.amenities, []),
            notes: body.notes ?? null,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "tenants": {
        const created = await prisma.tenant.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            unitId: body.unitId,
            name: body.name,
            email: body.email,
            phone: body.phone ?? "",
            idNumber: body.idNumber ?? "",
            gender: body.gender ?? "Prefer Not to Say",
            birthDate: body.birthDate ?? "",
            address: body.address ?? "",
            postalCode: body.postalCode ?? "",
            moveInDate: body.moveInDate ?? "",
            moveOutDate: body.moveOutDate ?? null,
            status: body.status ?? "Active",
            depositPaid: Number(body.depositPaid ?? 0),
            depositReturned: Number(body.depositReturned ?? 0),
            familyMembersJson: jsonStr(body.familyMembers, []),
            petsJson: jsonStr(body.pets, []),
            emergencyContactsJson: jsonStr(body.emergencyContacts, []),
            notes: body.notes ?? null,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "visitorPasses": {
        let tenantId = body.tenantId;
        let buildingId = body.buildingId;
        let unitNumber = body.unitNumber;
        if (user.role === "TENANT" && user.tenantId) {
          const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
          const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
          tenantId = user.tenantId;
          buildingId = tenant?.buildingId ?? user.assignedBuildingId ?? buildingId;
          unitNumber = unit?.unitNumber ?? unitNumber;
        }
        const created = await prisma.visitorPass.create({
          data: {
            id: body.id,
            code: body.code,
            buildingId,
            tenantId,
            unitNumber,
            visitorName: body.visitorName,
            visitorPhone: body.visitorPhone ?? "",
            purpose: body.purpose ?? "Personal Visit",
            validFrom: body.validFrom,
            validUntil: body.validUntil,
            status: user.role === "TENANT" ? "Pending Approval" : body.status ?? "Approved",
          },
        });
        await fanOutNotifications({
          actorUserId: user.id,
          actorName: user.name,
          buildingId,
          tenantId,
          includeStaff: true,
          includeTenant: user.role !== "TENANT",
          type: "pass",
          title: `Visitor Pass ${created.code} · Unit ${unitNumber}`,
          body: `${created.visitorName} (${created.purpose}) — ${created.status}`,
          hrefForStaff: "/visitor-passes",
          hrefForTenant: "/resident?tab=activity",
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "leaseTemplates": {
        const created = await prisma.leaseTemplate.create({
          data: {
            id: body.id,
            name: body.name,
            description: body.description ?? "",
            leaseType: body.leaseType,
            scope: body.scope ?? "Company-wide",
            buildingId: body.buildingId ?? null,
            version: body.version ?? "1.0",
            content: body.content ?? "",
            effectiveFrom: body.effectiveFrom ?? "",
            effectiveUntil: body.effectiveUntil ?? null,
            requiredClausesJson: jsonStr(body.requiredClauses, []),
            active: Boolean(body.active ?? true),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "leaseAgreements": {
        const created = await prisma.leaseAgreement.create({
          data: {
            id: body.id,
            leaseNumber: body.leaseNumber,
            buildingId: body.buildingId,
            unitId: body.unitId,
            tenantId: body.tenantId,
            templateId: body.templateId ?? null,
            type: body.type,
            startDate: body.startDate,
            endDate: body.endDate,
            renewalClause: Boolean(body.renewalClause),
            monthlyRent: Number(body.monthlyRent ?? 0),
            securityDeposit: Number(body.securityDeposit ?? 0),
            maintenanceFee: Number(body.maintenanceFee ?? 0),
            parkingFee: Number(body.parkingFee ?? 0),
            paymentDueDay: Number(body.paymentDueDay ?? 1),
            paymentMethod: body.paymentMethod ?? "Bank Transfer",
            maxOccupants: Number(body.maxOccupants ?? 2),
            petsAllowed: Boolean(body.petsAllowed),
            smokingAllowed: Boolean(body.smokingAllowed),
            signingMethod: body.signingMethod ?? "Digital Signing",
            status: body.status ?? "Draft",
            specialTerms: body.specialTerms ?? null,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "tasks": {
        const created = await prisma.taskItem.create({
          data: {
            id: body.id,
            code: body.code,
            buildingId: body.buildingId,
            unitNumber: body.unitNumber ?? null,
            title: body.title,
            description: body.description ?? "",
            type: body.type ?? "Maintenance",
            status: body.status ?? "To Do",
            priority: body.priority ?? "Normal",
            severity: body.severity ?? "Medium",
            assignedTo: body.assignedTo ?? "Unassigned",
            dueDate: body.dueDate ?? "",
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "maintenanceRequests": {
        let buildingId = body.buildingId;
        let unitNumber = body.unitNumber;
        let tenantName = body.tenantName;
        if (user.role === "TENANT" && user.tenantId) {
          const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
          const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
          buildingId = tenant?.buildingId ?? user.assignedBuildingId ?? buildingId;
          unitNumber = unit?.unitNumber ?? unitNumber;
          tenantName = tenant?.name ?? user.name;
        }
        const created = await prisma.maintenanceRequest.create({
          data: {
            id: body.id,
            code: body.code,
            buildingId,
            unitNumber,
            tenantName,
            title: body.title,
            category: body.category ?? "Other",
            priority: body.priority ?? "Normal",
            status: user.role === "TENANT" ? "New" : body.status ?? "New",
            photoUrl: typeof body.photoUrl === "string" && body.photoUrl.trim() ? body.photoUrl.trim() : null,
            createdAt: body.createdAt ?? new Date().toISOString().slice(0, 10),
          },
        });
        await fanOutNotifications({
          actorUserId: user.id,
          actorName: user.name,
          buildingId,
          includeStaff: true,
          type: "maintenance",
          title: `New Maintenance Request · Unit ${unitNumber}`,
          body: `${created.title} (${created.priority})`,
          hrefForStaff: "/maintenance",
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "workOrders": {
        const created = await prisma.workOrder.create({
          data: {
            id: body.id,
            code: body.code,
            buildingId: body.buildingId,
            unitNumber: body.unitNumber ?? "",
            title: body.title,
            assignee: body.assignee ?? "Kenji Sato",
            priority: body.priority ?? "Normal",
            status: body.status ?? "Scheduled",
            estimatedCost: Number(body.estimatedCost ?? 0),
            scheduledDate: body.scheduledDate ?? "",
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "schedules": {
        const created = await prisma.maintenanceSchedule.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            title: body.title,
            description: body.description ?? "",
            frequency: body.frequency ?? "Monthly",
            interval: Number(body.interval ?? 1),
            dayOfMonth: Number(body.dayOfMonth ?? 1),
            priority: body.priority ?? "Normal",
            preferredTime: body.preferredTime ?? "09:00",
            estimatedMinutes: Number(body.estimatedMinutes ?? 60),
            nextRun: body.nextRun ?? "",
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "inspections": {
        const created = await prisma.inspection.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            unitNumber: body.unitNumber ?? null,
            type: body.type ?? "Routine",
            date: body.date ?? "",
            inspector: body.inspector ?? "",
            status: body.status ?? "Scheduled",
            templateName: body.templateName ?? null,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "inspectionTemplates": {
        const created = await prisma.inspectionTemplate.create({
          data: {
            id: body.id,
            name: body.name,
            description: body.description ?? "",
            appliesTo: body.appliesTo ?? "Unit",
            active: Boolean(body.active ?? true),
            itemsJson: jsonStr(body.items, []),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "parts": {
        const created = await prisma.partInventoryItem.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            sku: body.sku,
            name: body.name,
            category: body.category ?? "Hardware",
            quantity: Number(body.quantity ?? 0),
            minStock: Number(body.minStock ?? 5),
            unitCost: Number(body.unitCost ?? 0),
            location: body.location ?? "",
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "facilities": {
        const created = await prisma.facility.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            name: body.name,
            description: body.description ?? "",
            type: body.type ?? "Other",
            status: body.status ?? "Active",
            rateAmount: Number(body.rateAmount ?? 0),
            ratePeriod: body.ratePeriod ?? "Hour",
            minPeople: Number(body.minPeople ?? 1),
            maxPeople: Number(body.maxPeople ?? 10),
            minUsageMinutes: Number(body.minUsageMinutes ?? 60),
            maxUsageMinutes: Number(body.maxUsageMinutes ?? 240),
            bufferBefore: Number(body.bufferBefore ?? 15),
            bufferAfter: Number(body.bufferAfter ?? 15),
            minNoticeHours: Number(body.minNoticeHours ?? 2),
            maxNoticeHours: Number(body.maxNoticeHours ?? 720),
            cancellationWindowHours: Number(body.cancellationWindowHours ?? 24),
            cancellationFinePct: Number(body.cancellationFinePct ?? 0),
            allowedFor: body.allowedFor ?? "Residents Only",
            requiresApproval: Boolean(body.requiresApproval),
            allowOverlap: Boolean(body.allowOverlap),
            equipment: body.equipment ?? "",
            operatingHoursJson: jsonStr(body.operatingHours, {}),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "bookings": {
        let buildingId = body.buildingId;
        let tenantName = body.tenantName ?? user.name;
        let unitNumber = body.unitNumber ?? "";

        if (user.role === "TENANT" && user.tenantId) {
          const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
          const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
          buildingId = tenant?.buildingId ?? user.assignedBuildingId ?? buildingId;
          tenantName = tenant?.name ?? user.name;
          unitNumber = unit?.unitNumber ?? unitNumber;
        }

        const facility = await prisma.facility.findUnique({ where: { id: body.facilityId } });
        if (!facility) {
          return NextResponse.json({ error: "Selected facility was not found." }, { status: 404 });
        }
        if (user.assignedBuildingId && facility.buildingId !== user.assignedBuildingId) {
          return NextResponse.json({ error: "Facility is outside your building." }, { status: 403 });
        }

        // Server-side anti-conflict slot validation
        if (!facility.allowOverlap) {
          const sameDayBookings = await prisma.facilityBooking.findMany({
            where: {
              facilityId: facility.id,
              date: body.date,
              status: { not: "Cancelled" },
            },
          });
          const incomingRange = parseTimeSlotRange(body.timeSlot);
          const conflict = sameDayBookings.find((b) => {
            if (b.timeSlot.trim() === String(body.timeSlot ?? "").trim()) return true;
            const existingRange = parseTimeSlotRange(b.timeSlot);
            if (!incomingRange || !existingRange) return false;
            return incomingRange[0] < existingRange[1] && incomingRange[1] > existingRange[0];
          });
          if (conflict) {
            return NextResponse.json(
              {
                error: `${facility.name} is already booked on ${body.date} (${conflict.timeSlot}). Please pick another slot.`,
              },
              { status: 409 }
            );
          }
        }

        const guests = Math.max(1, Number(body.guests ?? 1));
        const incomingRange = parseTimeSlotRange(body.timeSlot);
        const durationHours = incomingRange
          ? Math.max(1, (incomingRange[1] - incomingRange[0]) / 60)
          : 1;
        const computedTotal =
          facility.ratePeriod === "Hour"
            ? Math.round(facility.rateAmount * durationHours)
            : facility.rateAmount;

        const created = await prisma.facilityBooking.create({
          data: {
            id: body.id,
            buildingId: facility.buildingId,
            facilityId: facility.id,
            tenantName,
            unitNumber,
            date: body.date,
            timeSlot: body.timeSlot,
            guests,
            totalAmount: body.totalAmount !== undefined ? Number(body.totalAmount) : computedTotal,
            status:
              user.role === "TENANT"
                ? facility.requiresApproval
                  ? "Pending"
                  : "Confirmed"
                : body.status ?? "Pending",
          },
        });
        await fanOutNotifications({
          actorUserId: user.id,
          actorName: user.name,
          buildingId: facility.buildingId,
          includeStaff: true,
          type: "booking",
          title: `Facility Booking · ${facility.name}`,
          body: `${tenantName} (Unit ${unitNumber}) · ${created.date} ${created.timeSlot}`,
          hrefForStaff: "/facilities",
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "services": {
        const created = await prisma.catalogService.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            serviceKind: body.serviceKind ?? "Building Service",
            name: body.name,
            nameJa: body.nameJa ?? null,
            description: body.description ?? "",
            category: body.category ?? "Other",
            providerType: body.providerType ?? "In-House",
            providerName: body.providerName ?? null,
            unitTypeScope: body.unitTypeScope ?? "All Types",
            ownershipTypeScope: body.ownershipTypeScope ?? "All Types",
            billingType: body.billingType ?? "One-Time",
            billingFrequency: body.billingFrequency ?? null,
            amount: Number(body.amount ?? 0),
            mandatory: Boolean(body.mandatory),
            requiresApproval: Boolean(body.requiresApproval),
            cancellationPolicy: body.cancellationPolicy ?? "Immediate Cancellation",
            status: body.status ?? "Active",
            operatingHoursJson: jsonStr(body.operatingHours, {}),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "serviceRequests": {
        let buildingId = body.buildingId;
        let tenantId = body.tenantId;
        let tenantName = body.tenantName ?? user.name;
        let unitNumber = body.unitNumber ?? "";

        if (user.role === "TENANT" && user.tenantId) {
          const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
          const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
          buildingId = tenant?.buildingId ?? user.assignedBuildingId ?? buildingId;
          tenantId = user.tenantId;
          tenantName = tenant?.name ?? user.name;
          unitNumber = unit?.unitNumber ?? unitNumber;
        }

        const qty = Math.max(1, Number(body.quantity ?? 1));
        const unitPrice = Math.max(0, Number(body.unitPrice ?? 0));
        const totalAmount =
          body.totalAmount !== undefined ? Number(body.totalAmount) : qty * unitPrice;

        const created = await prisma.serviceRequestItem.create({
          data: {
            id: body.id,
            code: body.code,
            buildingId,
            serviceId: body.serviceId,
            serviceName: body.serviceName,
            serviceKind: body.serviceKind,
            tenantId,
            tenantName,
            unitNumber,
            requestType: body.requestType ?? "On-Demand",
            quantity: qty,
            unitPrice,
            totalAmount,
            status: user.role === "TENANT" ? "Pending" : body.status ?? "Pending",
            createdAt: body.createdAt ?? new Date().toISOString().slice(0, 10),
            notes: body.notes ?? null,
          },
        });
        await fanOutNotifications({
          actorUserId: user.id,
          actorName: user.name,
          buildingId,
          includeStaff: true,
          type: "service",
          title: `New Service Order · Unit ${unitNumber}`,
          body: `${created.serviceName} ×${created.quantity} (${tenantName})`,
          hrefForStaff: "/service-requests",
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "foodItems": {
        const created = await prisma.foodMenuItem.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            nameEn: body.nameEn,
            nameJa: body.nameJa ?? "",
            prepTimeMinutes: Number(body.prepTimeMinutes ?? 15),
            categoriesJson: jsonStr(body.categories, []),
            dietaryTagsJson: jsonStr(body.dietaryTags, []),
            basePrice: Number(body.basePrice ?? 0),
            pricingType: body.pricingType ?? "Fixed",
            availability: body.availability ?? "Available",
            ingredients: body.ingredients ?? "",
            calories: Number(body.calories ?? 0),
            protein: Number(body.protein ?? 0),
            carbs: Number(body.carbs ?? 0),
            fat: Number(body.fat ?? 0),
            allergensJson: jsonStr(body.allergens, []),
            modifiersJson: jsonStr(body.modifiers, []),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "announcements": {
        const created = await prisma.announcementItem.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            title: body.title,
            titleJa: body.titleJa ?? null,
            content: body.content ?? "",
            contentJa: body.contentJa ?? null,
            targetAudience: body.targetAudience ?? "All Residents",
            type: body.type ?? "General",
            priority: body.priority ?? "Normal",
            channelsJson: jsonStr(body.channels, ["In-App"]),
            status: body.status ?? "Published",
            publishAt: body.publishAt ?? null,
            expiresAt: body.expiresAt ?? null,
            createdAt: body.createdAt ?? new Date().toISOString().slice(0, 10),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "faqs": {
        const created = await prisma.faqItem.create({
          data: {
            id: body.id,
            buildingId: body.buildingId ?? "all",
            category: body.category ?? "General",
            question: body.question,
            answer: body.answer,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "surveys": {
        const created = await prisma.surveyItem.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            title: body.title,
            description: body.description ?? "",
            startsAt: body.startsAt ?? "",
            endsAt: body.endsAt ?? "",
            anonymous: Boolean(body.anonymous),
            status: body.status ?? "Active",
            responsesCount: Number(body.responsesCount ?? 0),
            questionsJson: jsonStr(body.questions, []),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "news": {
        const created = await prisma.newsArticle.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            title: body.title,
            excerpt: body.excerpt ?? "",
            content: body.content ?? "",
            status: body.status ?? "Published",
            createdAt: body.createdAt ?? new Date().toISOString().slice(0, 10),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "invoices": {
        const created = await prisma.invoiceItem.create({
          data: {
            id: body.id,
            invoiceNumber: body.invoiceNumber,
            buildingId: body.buildingId,
            tenantId: body.tenantId,
            tenantName: body.tenantName,
            unitNumber: body.unitNumber,
            leaseId: body.leaseId ?? null,
            mode: body.mode ?? "With Lease",
            issueDate: body.issueDate,
            dueDate: body.dueDate,
            periodStart: body.periodStart,
            periodEnd: body.periodEnd,
            status: body.status ?? "Sent",
            lineItemsJson: jsonStr(body.lineItems, []),
            notes: body.notes ?? null,
            internalNotes: body.internalNotes ?? null,
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      case "files": {
        const created = await prisma.libraryFile.create({
          data: {
            id: body.id,
            buildingId: body.buildingId,
            title: body.title,
            fileName: body.fileName,
            fileUrl: typeof body.fileUrl === "string" && body.fileUrl.trim() ? body.fileUrl.trim() : null,
            category: body.category ?? "Report",
            sizeKb: Number(body.sizeKb ?? 100),
            status: body.status ?? "Active",
            uploadedBy: body.uploadedBy ?? user.name,
            uploadedAt: body.uploadedAt ?? new Date().toISOString().slice(0, 10),
            expiryDate: body.expiryDate ?? null,
            visibleToTenants: Boolean(body.visibleToTenants),
            confidential: Boolean(body.confidential),
            tagsJson: jsonStr(body.tags, []),
          },
        });
        return NextResponse.json({ item: created }, { status: 201 });
      }

      default:
        return NextResponse.json({ error: `Unknown resource: ${resource}` }, { status: 400 });
    }
  } catch (err: any) {
    console.error("POST entity error:", err);
    return NextResponse.json(
      { error: err?.message ?? "Failed to create record" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { resource } = await context.params;
    if (!canMutateResource(user.role, resource, "PATCH")) {
      return NextResponse.json({ error: "Forbidden for your role" }, { status: 403 });
    }

    const body = await request.json();
    const id = body.id as string;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    // Enforce building scope on PATCH for assigned-building roles
    if (user.assignedBuildingId) {
      if (resource === "buildings") {
        if (id !== user.assignedBuildingId) {
          return NextResponse.json({ error: "Out of assigned building scope" }, { status: 403 });
        }
      } else {
        const modelMap: Record<string, any> = {
          units: prisma.unit,
          tenants: prisma.tenant,
          visitorPasses: prisma.visitorPass,
          leaseAgreements: prisma.leaseAgreement,
          tasks: prisma.taskItem,
          workOrders: prisma.workOrder,
          facilities: prisma.facility,
          bookings: prisma.facilityBooking,
          services: prisma.catalogService,
          serviceRequests: prisma.serviceRequestItem,
          foodItems: prisma.foodMenuItem,
          invoices: prisma.invoiceItem,
        };
        const model = modelMap[resource];
        if (model) {
          const existing = await model.findUnique({ where: { id }, select: { buildingId: true } });
          if (existing && existing.buildingId !== user.assignedBuildingId) {
            return NextResponse.json({ error: "Out of assigned building scope" }, { status: 403 });
          }
        }
      }
    }

    switch (resource) {
      case "buildings": {
        const updated = await prisma.building.update({
          where: { id },
          data: {
            name: body.name,
            slug: body.slug,
            type: body.type,
            status: body.status,
            floors: body.floors !== undefined ? Number(body.floors) : undefined,
            parkingSpaces: body.parkingSpaces !== undefined ? Number(body.parkingSpaces) : undefined,
            yearBuilt: body.yearBuilt !== undefined ? Number(body.yearBuilt) : undefined,
            description: body.description,
            address: body.address,
            city: body.city,
            state: body.state,
            postalCode: body.postalCode,
            country: body.country,
            phone: body.phone,
            email: body.email,
            amenitiesJson: body.amenities !== undefined ? jsonStr(body.amenities, []) : undefined,
            policiesJson: body.policies !== undefined ? jsonStr(body.policies, {}) : undefined,
            accentGradient: body.accentGradient,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "units": {
        const updated = await prisma.unit.update({
          where: { id },
          data: {
            unitNumber: body.unitNumber,
            displayName: body.displayName ?? null,
            type: body.type,
            floor: body.floor !== undefined ? Number(body.floor) : undefined,
            designation: body.designation,
            sizeSqm: body.sizeSqm !== undefined ? Number(body.sizeSqm) : undefined,
            status: body.status,
            ownershipType: body.ownershipType,
            rentAmount: body.rentAmount !== undefined ? Number(body.rentAmount) : undefined,
            bedrooms: body.bedrooms !== undefined ? Number(body.bedrooms) : undefined,
            bathrooms: body.bathrooms !== undefined ? Number(body.bathrooms) : undefined,
            livingRooms: body.livingRooms !== undefined ? Number(body.livingRooms) : undefined,
            amenitiesJson: body.amenities !== undefined ? jsonStr(body.amenities, []) : undefined,
            notes: body.notes ?? null,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "tenants": {
        const updated = await prisma.tenant.update({
          where: { id },
          data: {
            name: body.name,
            email: body.email,
            phone: body.phone,
            idNumber: body.idNumber,
            gender: body.gender,
            birthDate: body.birthDate,
            address: body.address,
            postalCode: body.postalCode,
            moveInDate: body.moveInDate,
            moveOutDate: body.moveOutDate ?? null,
            status: body.status,
            depositPaid: body.depositPaid !== undefined ? Number(body.depositPaid) : undefined,
            depositReturned: body.depositReturned !== undefined ? Number(body.depositReturned) : undefined,
            familyMembersJson: body.familyMembers !== undefined ? jsonStr(body.familyMembers, []) : undefined,
            petsJson: body.pets !== undefined ? jsonStr(body.pets, []) : undefined,
            emergencyContactsJson:
              body.emergencyContacts !== undefined ? jsonStr(body.emergencyContacts, []) : undefined,
            notes: body.notes ?? null,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "visitorPasses": {
        if (user.role === "TENANT") {
          const existing = await prisma.visitorPass.findUnique({ where: { id } });
          if (!existing || existing.tenantId !== user.tenantId) {
            return NextResponse.json({ error: "Cannot modify another resident's pass" }, { status: 403 });
          }
        }
        const updated = await prisma.visitorPass.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "leaseAgreements": {
        const updated = await prisma.leaseAgreement.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "tasks": {
        const updated = await prisma.taskItem.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "workOrders": {
        const updated = await prisma.workOrder.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "facilities": {
        const updated = await prisma.facility.update({
          where: { id },
          data: {
            name: body.name,
            description: body.description,
            type: body.type,
            status: body.status,
            rateAmount: body.rateAmount !== undefined ? Number(body.rateAmount) : undefined,
            ratePeriod: body.ratePeriod,
            minPeople: body.minPeople !== undefined ? Number(body.minPeople) : undefined,
            maxPeople: body.maxPeople !== undefined ? Number(body.maxPeople) : undefined,
            minUsageMinutes: body.minUsageMinutes !== undefined ? Number(body.minUsageMinutes) : undefined,
            maxUsageMinutes: body.maxUsageMinutes !== undefined ? Number(body.maxUsageMinutes) : undefined,
            bufferBefore: body.bufferBefore !== undefined ? Number(body.bufferBefore) : undefined,
            bufferAfter: body.bufferAfter !== undefined ? Number(body.bufferAfter) : undefined,
            minNoticeHours: body.minNoticeHours !== undefined ? Number(body.minNoticeHours) : undefined,
            maxNoticeHours: body.maxNoticeHours !== undefined ? Number(body.maxNoticeHours) : undefined,
            cancellationWindowHours:
              body.cancellationWindowHours !== undefined ? Number(body.cancellationWindowHours) : undefined,
            cancellationFinePct:
              body.cancellationFinePct !== undefined ? Number(body.cancellationFinePct) : undefined,
            allowedFor: body.allowedFor,
            requiresApproval: body.requiresApproval,
            allowOverlap: body.allowOverlap,
            equipment: body.equipment,
            operatingHoursJson:
              body.operatingHours !== undefined ? jsonStr(body.operatingHours, {}) : undefined,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "bookings": {
        if (user.role === "TENANT" && user.tenantId) {
          const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
          const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
          const existing = await prisma.facilityBooking.findUnique({ where: { id } });
          if (!existing || !unit || existing.unitNumber !== unit.unitNumber) {
            return NextResponse.json({ error: "Cannot modify another resident's booking" }, { status: 403 });
          }
          if (body.status !== "Cancelled") {
            return NextResponse.json({ error: "Tenants can only cancel their own bookings" }, { status: 403 });
          }
        }
        const updated = await prisma.facilityBooking.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "services": {
        const updated = await prisma.catalogService.update({
          where: { id },
          data: {
            serviceKind: body.serviceKind,
            name: body.name,
            nameJa: body.nameJa ?? null,
            description: body.description,
            category: body.category,
            providerType: body.providerType,
            providerName: body.providerName ?? null,
            unitTypeScope: body.unitTypeScope,
            ownershipTypeScope: body.ownershipTypeScope,
            billingType: body.billingType,
            billingFrequency: body.billingFrequency ?? null,
            amount: body.amount !== undefined ? Number(body.amount) : undefined,
            mandatory: body.mandatory,
            requiresApproval: body.requiresApproval,
            cancellationPolicy: body.cancellationPolicy,
            status: body.status,
            operatingHoursJson:
              body.operatingHours !== undefined ? jsonStr(body.operatingHours, {}) : undefined,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "serviceRequests": {
        const updated = await prisma.serviceRequestItem.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      case "foodItems": {
        const updated = await prisma.foodMenuItem.update({
          where: { id },
          data: {
            nameEn: body.nameEn,
            nameJa: body.nameJa,
            prepTimeMinutes:
              body.prepTimeMinutes !== undefined ? Number(body.prepTimeMinutes) : undefined,
            categoriesJson: body.categories !== undefined ? jsonStr(body.categories, []) : undefined,
            dietaryTagsJson: body.dietaryTags !== undefined ? jsonStr(body.dietaryTags, []) : undefined,
            basePrice: body.basePrice !== undefined ? Number(body.basePrice) : undefined,
            pricingType: body.pricingType,
            availability: body.availability,
            ingredients: body.ingredients,
            calories: body.calories !== undefined ? Number(body.calories) : undefined,
            protein: body.protein !== undefined ? Number(body.protein) : undefined,
            carbs: body.carbs !== undefined ? Number(body.carbs) : undefined,
            fat: body.fat !== undefined ? Number(body.fat) : undefined,
            allergensJson: body.allergens !== undefined ? jsonStr(body.allergens, []) : undefined,
            modifiersJson: body.modifiers !== undefined ? jsonStr(body.modifiers, []) : undefined,
          },
        });
        return NextResponse.json({ item: updated });
      }

      case "invoices": {
        if (user.role === "TENANT") {
          const existing = await prisma.invoiceItem.findUnique({ where: { id } });
          if (!existing || existing.tenantId !== user.tenantId) {
            return NextResponse.json({ error: "Cannot modify another resident's invoice" }, { status: 403 });
          }
          if (body.status !== "Paid") {
            return NextResponse.json({ error: "Tenants can only pay invoices" }, { status: 403 });
          }
        }
        const updated = await prisma.invoiceItem.update({
          where: { id },
          data: { status: body.status },
        });
        return NextResponse.json({ item: updated });
      }

      default:
        return NextResponse.json({ error: `Unsupported PATCH resource: ${resource}` }, { status: 400 });
    }
  } catch (err: any) {
    console.error("PATCH entity error:", err);
    return NextResponse.json(
      { error: err?.message ?? "Failed to update record" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { resource } = await context.params;
    if (!canMutateResource(user.role, resource, "DELETE")) {
      return NextResponse.json({ error: "Forbidden for your role" }, { status: 403 });
    }

    const body = await request.json();
    const ids: string[] = Array.isArray(body.ids) ? body.ids : body.id ? [body.id] : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: "Missing ids" }, { status: 400 });
    }

    if (resource === "files") {
      const whereClause = user.assignedBuildingId
        ? { id: { in: ids }, buildingId: user.assignedBuildingId }
        : { id: { in: ids } };
      await prisma.libraryFile.deleteMany({ where: whereClause });
      return NextResponse.json({ deleted: ids.length });
    }

    return NextResponse.json({ error: `Unsupported DELETE resource: ${resource}` }, { status: 400 });
  } catch (err: any) {
    console.error("DELETE entity error:", err);
    return NextResponse.json(
      { error: err?.message ?? "Failed to delete record" },
      { status: 500 }
    );
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
