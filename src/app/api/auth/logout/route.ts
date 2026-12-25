import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";
import { clearSessionCookie, deleteSession, SESSION_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    // Clear the browser cookie immediately and remove the DB session row right after response flushes
    if (token) {
      after(async () => {
        try {
          await deleteSession(token);
        } catch (err) {
          console.error("Deferred session cleanup error:", err);
        }
      });
    }

    const res = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "private, no-store" } }
    );
    clearSessionCookie(res);
    return res;
  } catch (err) {
    console.error("Logout error:", err);
    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  }
}
