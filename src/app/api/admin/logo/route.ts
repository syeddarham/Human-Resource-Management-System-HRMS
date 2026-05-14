import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export const runtime = "nodejs";

async function resolveCompanyId(): Promise<number | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  const session = verifyAuthToken(token);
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

export async function POST(request: Request) {
  const companyId = await resolveCompanyId();
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("logo") as File | null;

  if (!file) return NextResponse.json({ message: "No file provided." }, { status: 400 });

  // Validate type
  const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ message: "Invalid file type. Use PNG, JPG, SVG or WebP." }, { status: 400 });
  }

  // Max 2MB
  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ message: "File too large. Max size is 2MB." }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const filename = `company-${companyId}-logo.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "images", "logos");
  const filePath = path.join(uploadDir, filename);

  // Ensure directory exists
  await mkdir(uploadDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const publicUrl = `/images/logos/${filename}`;

  // Persist URL in DB
  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE company SET logo_url = ? WHERE company_id = ?",
      [publicUrl, companyId]
    );
  } finally {
    connection.release();
  }

  return NextResponse.json({ url: publicUrl });
}
