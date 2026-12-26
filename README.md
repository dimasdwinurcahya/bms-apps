# Sora BMS — Material Design 3 Building Management Platform

A full-stack, multi-role **Building Management System (BMS)** and mobile-first **Resident Portal** built with **Next.js 16**, **Google Material Design 3 (`@mui/material` + Tailwind CSS v4)**, **Prisma ORM**, and **Supabase** (PostgreSQL, Storage, and Realtime).

**Live Demo:** [sora-bms.vercel.app](https://sora-bms.vercel.app) · **Case Study:** [dimas.figma.site/projects/building-management](https://dimas.figma.site/projects/building-management)

---

## Live Demo Accounts

Use the 1-click **Quick Login by Role** buttons on `/signin` (all passwords: `password`):

| Role | Email | Portal | Scope |
|---|---|---|---|
| **Super Admin** | `admin@sora-bms.com` | `/dashboard` | All buildings · Full 18 modules + System Settings & AI Controls |
| **Building Manager** | `manager@sora-bms.com` | `/dashboard` | Sunset Residences · Properties, Leases, Invoices & Operations |
| **Ops / Front Desk** | `staff@sora-bms.com` | `/dashboard` | Sunset Residences · Passes, Tasks, Maintenance, Facilities, Chat |
| **Resident / Tenant** | `tenant@sora-bms.com` | `/resident` | Unit 108 · Amenities, Services, Repairs, QR Passes, Chat & Billing |

---

## Key Features

### Admin & Operations BMS (`/dashboard`, `/buildings`, `/maintenance`, ...)
- **7 Structured Navigation Domains** consolidating 18 building modules & 13 multi-step wizards into standardized M3 flows.
- **5-Domain Building Workspace** (`Overview`, `Units`, `People & Access`, `Amenities & Services`, `Files & Docs`).
- **Role-Based Access Control (RBAC)** enforced in both UI controls and server-side API route guards (`assignedBuildingId` & unit isolation).
- **Maintenance Loop:** Receive resident repair tickets (with attached cloud damage photos) and convert 1-click into scheduled Work Orders.
- **Real Cloud File Library:** Upload documents & images directly to **Supabase Storage** (`sora-files`) with instant open/download links.
- **Billing & Reports:** Generate downloadable **PDF Invoice Receipts** (`jsPDF`) and tab-aware live **CSV exports** from PostgreSQL.

### Mobile-First Resident Portal (`/resident`)
- **Facility Booking with Anti-Conflict Guard:** Live slot availability lookup (`/api/facilities/availability`) + server-side `HTTP 409 Conflict` overlap prevention.
- **Concierge Services & Food Menu Ordering:** Place service or room-dining orders directly into the Front Desk `/service-requests` queue.
- **Maintenance Reporting with Real Photo Upload:** Attach photos from phone/desktop directly to Supabase Storage.
- **Digital Lobby Visitor Passes:** Issue QR passes with Lobby approval workflow and one-tap code copy.
- **Real-Time Sync (`● Live`):** Instant cross-tab / cross-device updates for chat, passes, bookings, service orders, and tickets via **Supabase Realtime Broadcast**.

---

## Tech Stack

- **Frontend & Design System:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Google Material Design 3 (`@mui/material`), Tailwind CSS v4, Recharts, Lucide Icons, Light/Dark tokenized surfaces.
- **Backend & Auth:** Next.js Route Handlers (pinned to Vercel `sin1` Singapore), `bcryptjs` + `HttpOnly` session cookies, server-side RBAC, Zod validation.
- **Database & Cloud:** Prisma ORM (28 relational models), Supabase PostgreSQL (`ap-southeast-1` Supavisor connection pooling), Supabase Storage, Supabase Realtime, Vercel Production.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill DATABASE_URL, DIRECT_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. Push schema & seed demo data
npx prisma db push
npm run db:seed

# 4. Run development server
npm run dev
```

Open http://localhost:3000/signin to sign in.
