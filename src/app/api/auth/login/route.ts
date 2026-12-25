import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, setSessionCookie } from "@/lib/auth";
import { loadBootstrapData } from "@/lib/bootstrap-data";
import { AuthUser, UserRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.active) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      avatarInitials: user.avatarInitials,
      assignedBuildingId: user.assignedBuildingId,
      tenantId: user.tenantId,
    };

    // Create DB session AND load scoped bootstrap payload in parallel — eliminates a second /api/bootstrap round-trip on login!
    const [{ token, expiresAt }, data] = await Promise.all([
      createSession(user.id),
      loadBootstrapData(authUser),
    ]);

    const res = NextResponse.json(
      { user: authUser, data },
      { headers: { "Cache-Control": "private, no-store" } }
    );
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
