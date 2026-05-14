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

// PATCH — update user
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { full_name, username, phone, password, is_active } = body;

  const conn = await pool.getConnection();
  try {
    // Verify ownership
    const [owned] = await conn.query<any[]>(
      "SELECT user_id FROM user_account WHERE user_id = ? AND company_id = ? LIMIT 1",
      [id, companyId]
    );
    if (owned.length === 0) return NextResponse.json({ message: "Not found." }, { status: 404 });

    // Check email uniqueness (excluding self)
    if (username) {
      const [dup] = await conn.query<any[]>(
        "SELECT user_id FROM user_account WHERE username = ? AND company_id = ? AND user_id != ? LIMIT 1",
        [username.toLowerCase().trim(), companyId, id]
      );
      if (dup.length > 0) return NextResponse.json({ message: "Email already in use." }, { status: 409 });
    }

    const sets: string[] = [];
    const vals: any[]    = [];

    if (full_name !== undefined) { sets.push("full_name = ?"); vals.push(full_name); }
    if (username  !== undefined) { sets.push("username = ?");  vals.push(username.toLowerCase().trim()); }
    if (phone     !== undefined) { sets.push("phone = ?");     vals.push(phone || null); }
    if (is_active !== undefined) { sets.push("is_active = ?"); vals.push(is_active ? 1 : 0); }
    if (password  && password.length > 0) {
      sets.push("password_hash = ?");
      vals.push(hashPassword(password));
    }

    if (sets.length === 0) return NextResponse.json({ message: "Nothing to update." }, { status: 400 });

    vals.push(id);
    await conn.query(`UPDATE user_account SET ${sets.join(", ")} WHERE user_id = ?`, vals);
    return NextResponse.json({ message: "User updated." });
  } finally { conn.release(); }
}

// DELETE — remove user
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Prevent self-deletion
  if (session && String(session.userId) === String(id)) {
    return NextResponse.json({ message: "You cannot delete your own account." }, { status: 403 });
  }

  const conn = await pool.getConnection();
  try {
    const [owned] = await conn.query<any[]>(
      "SELECT user_id FROM user_account WHERE user_id = ? AND company_id = ? LIMIT 1",
      [id, companyId]
    );
    if (owned.length === 0) return NextResponse.json({ message: "Not found." }, { status: 404 });

    await conn.query("DELETE FROM user_account WHERE user_id = ?", [id]);
    return NextResponse.json({ message: "User deleted." });
  } finally { conn.release(); }
}
