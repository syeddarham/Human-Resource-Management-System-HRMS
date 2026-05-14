import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import { existsSync, unlinkSync } from "fs";
import path from "path";

export const runtime = "nodejs";

async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
  if (!session) return null;
  if (session.companyId) return session.companyId;
  if (session.userId) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query<any[]>("SELECT company_id FROM user_account WHERE user_id = ? LIMIT 1", [session.userId]);
      return rows[0]?.company_id ?? null;
    } finally { conn.release(); }
  }
  return null;
}

// POST /api/employees/[id]/avatar — upload or replace profile image
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    // Verify ownership
    const [owned] = await conn.query<any[]>(
      "SELECT employee_id, profile_image FROM employee WHERE employee_id = ? AND company_id = ? LIMIT 1",
      [id, companyId]
    );
    if (!owned.length) return NextResponse.json({ message: "Not found" }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get("avatar") as File | null;
    if (!file || !file.size) return NextResponse.json({ message: "No file provided." }, { status: 400 });

    // Validate type
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ message: "Only JPEG, PNG, WebP or GIF allowed." }, { status: 422 });
    }

    // Delete old file
    if (owned[0].profile_image) {
      const oldPath = path.join(process.cwd(), "public", owned[0].profile_image);
      if (existsSync(oldPath)) { try { unlinkSync(oldPath); } catch {} }
    }

    // Save new file
    const dir = path.join(process.cwd(), "public", "uploads", "avatars");
    await mkdir(dir, { recursive: true });
    const ext      = file.name.split(".").pop() ?? "jpg";
    const fileName = `emp-${id}-${Date.now()}.${ext}`;
    const filePath = path.join(dir, fileName);
    await writeFile(filePath, Buffer.from(await file.arrayBuffer()));

    const imageUrl = `/uploads/avatars/${fileName}`;
    await conn.query("UPDATE employee SET profile_image = ? WHERE employee_id = ?", [imageUrl, id]);

    return NextResponse.json({ profile_image: imageUrl });
  } finally {
    conn.release();
  }
}

// DELETE /api/employees/[id]/avatar — remove profile image
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [owned] = await conn.query<any[]>(
      "SELECT profile_image FROM employee WHERE employee_id = ? AND company_id = ? LIMIT 1",
      [id, companyId]
    );
    if (!owned.length) return NextResponse.json({ message: "Not found" }, { status: 404 });

    if (owned[0].profile_image) {
      const oldPath = path.join(process.cwd(), "public", owned[0].profile_image);
      if (existsSync(oldPath)) { try { unlinkSync(oldPath); } catch {} }
      await conn.query("UPDATE employee SET profile_image = NULL WHERE employee_id = ?", [id]);
    }
    return NextResponse.json({ message: "Avatar removed." });
  } finally {
    conn.release();
  }
}
