import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName, hashPassword } from "@/lib/auth";
import pool from "@/lib/db";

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

// GET — list users with optional search
export async function GET(request: Request) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const name  = searchParams.get("name")  ?? "";
  const email = searchParams.get("email") ?? "";
  const phone = searchParams.get("phone") ?? "";
  const unlinkedOnly = searchParams.get("unlinkedOnly") === "true";

  const conn = await pool.getConnection();
  try {
    let sql = `
      SELECT ua.user_id, ua.full_name, ua.username, ua.phone, ua.is_active, ua.last_login_at, ua.created_at,
             ua.employee_id, r.role_name
      FROM user_account ua
      LEFT JOIN role r ON r.role_id = ua.role_id
      WHERE ua.company_id = ?`;
    const params: any[] = [companyId];

    if (unlinkedOnly) { sql += " AND ua.employee_id IS NULL"; }

    if (name)  { sql += " AND ua.full_name LIKE ?";  params.push(`%${name}%`); }
    if (email) { sql += " AND ua.username   LIKE ?";  params.push(`%${email}%`); }
    if (phone) { sql += " AND ua.phone      LIKE ?";  params.push(`%${phone}%`); }

    sql += " ORDER BY ua.created_at DESC";

    const [rows] = await conn.query<any[]>(sql, params);
    return NextResponse.json(rows);
  } finally { conn.release(); }
}

// POST — create user
export async function POST(request: Request) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { full_name, username, phone, password, is_active } = body;

  if (!full_name || !username || !password) {
    return NextResponse.json({ message: "Name, email, and password are required." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.query<any[]>(
      "SELECT user_id FROM user_account WHERE username = ? AND company_id = ? LIMIT 1",
      [username.toLowerCase().trim(), companyId]
    );
    if (existing.length > 0) {
      return NextResponse.json({ message: "A user with this email already exists." }, { status: 409 });
    }

    const hash = hashPassword(password);
    await conn.query(
      `INSERT INTO user_account (full_name, username, phone, password_hash, is_active, company_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [full_name, username.toLowerCase().trim(), phone || null, hash, is_active ? 1 : 0, companyId]
    );
    return NextResponse.json({ message: "User created." }, { status: 201 });
  } finally { conn.release(); }
}
