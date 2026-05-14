import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export const runtime = "nodejs";

async function getAuthSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
  if (!session) return null;
  if (session.companyId) return session.companyId;
  if (session.userId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query<any[]>(
        "SELECT company_id FROM user_account WHERE user_id = ? LIMIT 1",
        [session.userId]
      );
      return (rows[0]?.company_id as number) ?? null;
    } finally {
      connection.release();
    }
  }
  return null;
}

const SLOTS = ["light", "dark", "favicon"] as const;
type Slot = typeof SLOTS[number];

export async function POST(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const slot = formData.get("slot") as Slot;

  if (!file) return NextResponse.json({ message: "No file." }, { status: 400 });
  if (!SLOTS.includes(slot)) return NextResponse.json({ message: "Invalid slot." }, { status: 400 });

  const allowed = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"];
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ message: "Invalid type. Use PNG, JPG, SVG, WebP or ICO." }, { status: 400 });
  }
  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ message: "File too large. Max 2 MB." }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const filename = `company-${companyId}-brand-${slot}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "images", "branding");
  const filePath = path.join(uploadDir, filename);

  await mkdir(uploadDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const publicUrl = `/images/branding/${filename}`;

  // Save URL back into brand_settings
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      "SELECT brand_settings FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const existing = rows[0]?.brand_settings;
    const current = existing ? (typeof existing === "string" ? JSON.parse(existing) : existing) : {};
    const fieldMap: Record<Slot, string> = { light: "lightLogo", dark: "darkLogo", favicon: "favicon" };
    current[fieldMap[slot]] = publicUrl;
    await connection.query(
      "UPDATE company SET brand_settings = ? WHERE company_id = ?",
      [JSON.stringify(current), companyId]
    );
  } finally {
    connection.release();
  }

  return NextResponse.json({ url: publicUrl });
}
