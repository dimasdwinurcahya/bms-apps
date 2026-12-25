import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadBootstrapData } from "@/lib/bootstrap-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const data = await loadBootstrapData(user);

    return NextResponse.json(
      {
        authenticated: true,
        user,
        data,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("Bootstrap error:", err);
    return NextResponse.json({ error: "Failed to load data." }, { status: 500 });
  }
}
