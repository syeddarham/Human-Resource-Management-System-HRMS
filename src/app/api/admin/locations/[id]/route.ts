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

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>) {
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
  const allowed = ["name", "city", "state", "province", "zip_code", "country", "phone", "fax", "address", "notes"];
  const fields: string[] = [];
  const values: any[] = [];
  for (const key of allowed) {
    if (body[key] !== undefined) { fields.push(`${key} = ?`); values.push(body[key]); }
  }
  if (!fields.length) return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
  values.push(id, companyId);

  const connection = await pool.getConnection();
  try {
    await connection.query(
      `UPDATE location SET ${fields.join(", ")} WHERE location_id = ? AND company_id = ?`,
      values
    );
    return NextResponse.json({ message: "Location updated." });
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
      "DELETE FROM location WHERE location_id = ? AND company_id = ?",
      [id, companyId]
    );
    return NextResponse.json({ message: "Deleted." });
  } finally {
    connection.release();
  }
}
