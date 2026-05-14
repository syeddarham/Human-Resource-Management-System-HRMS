import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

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

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, description, is_required } = body;

  const connection = await pool.getConnection();
  try {
    const fields: string[] = [];
    const values: any[] = [];
    if (name !== undefined) { fields.push("name = ?"); values.push(name.trim()); }
    if (description !== undefined) { fields.push("description = ?"); values.push(description); }
    if (is_required !== undefined) { fields.push("is_required = ?"); values.push(is_required ? 1 : 0); }
    if (!fields.length) return NextResponse.json({ message: "Nothing to update." }, { status: 400 });
    values.push(id, companyId);
    await connection.query(
      `UPDATE company_type SET ${fields.join(", ")} WHERE type_id = ? AND company_id = ?`,
      values
    );
    return NextResponse.json({ message: "Updated." });
  } finally {
    connection.release();
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "DELETE FROM company_type WHERE type_id = ? AND company_id = ?",
      [id, companyId]
    );
    return NextResponse.json({ message: "Deleted." });
  } finally {
    connection.release();
  }
}
