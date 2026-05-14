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
  const { designation_name, department_id, location_id } = body;
  
  const connection = await pool.getConnection();
  try {
    const fields: string[] = [];
    const values: any[] = [];
    if (designation_name !== undefined) { fields.push("designation_name = ?"); values.push(designation_name); }
    if (department_id !== undefined) { fields.push("department_id = ?"); values.push(department_id); }
    if (location_id !== undefined) { fields.push("location_id = ?"); values.push(location_id); }
    
    if (!fields.length) return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    
    values.push(id, companyId);
    await connection.query(
      `UPDATE designation SET ${fields.join(", ")} WHERE designation_id = ? AND company_id = ?`,
      values
    );
    return NextResponse.json({ message: "Designation updated." });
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
      "DELETE FROM designation WHERE designation_id = ? AND company_id = ?",
      [id, companyId]
    );
    return NextResponse.json({ message: "Deleted." });
  } finally {
    connection.release();
  }
}
