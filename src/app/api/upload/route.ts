import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BUCKET = "sora-files";
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/csv",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function sanitizeName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "upload";
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: "Storage is not configured on this server." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "library");
    const folder = folderRaw === "maintenance" ? "maintenance" : "library";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit." },
        { status: 400 }
      );
    }

    const mimeType = file.type || "application/octet-stream";
    if (!ALLOWED_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported file type (${mimeType}). Upload JPG, PNG, WebP, PDF, CSV, or Office docs.` },
        { status: 400 }
      );
    }

    if (folder === "maintenance" && !mimeType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Maintenance photo must be an image (JPG, PNG, WebP, or GIF)." },
        { status: 400 }
      );
    }

    const safeName = sanitizeName(file.name);
    const objectPath = `${folder}/${user.id}/${Date.now()}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();

    const uploadRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectPath}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          apikey: SUPABASE_ANON_KEY,
          "Content-Type": mimeType,
          "x-upsert": "false",
        },
        body: arrayBuffer,
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      console.error("Supabase Storage upload error:", uploadRes.status, errText);
      return NextResponse.json(
        { error: "Cloud storage rejected the upload. Please try again." },
        { status: 502 }
      );
    }

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${objectPath}`;
    return NextResponse.json(
      {
        url: publicUrl,
        path: objectPath,
        fileName: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload API error:", err);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
