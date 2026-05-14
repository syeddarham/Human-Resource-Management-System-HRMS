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

async function getCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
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
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  const { employee_id, award_type_id, award_date, notes, status } = body;

  const fields: string[] = [];
  const values: any[] = [];

  if (employee_id !== undefined) { fields.push("employee_id = ?"); values.push(employee_id); }
  if (award_type_id !== undefined) { fields.push("award_type_id = ?"); values.push(award_type_id); }
  if (award_date !== undefined) { fields.push("award_date = ?"); values.push(award_date); }
  if (notes !== undefined) { fields.push("notes = ?"); values.push(notes ?? null); }
  if (status !== undefined) { fields.push("status = ?"); values.push(status); }

  if (!fields.length) {
    return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    await connection.query(
      `UPDATE award SET ${fields.join(", ")}
       WHERE award_id = ? AND company_id = ?`,
      [...values, id, companyId]
    );

    return NextResponse.json({ message: "Updated" });
  } catch (error) {
    console.error("Failed to update award:", error);
    return NextResponse.json({ message: "Failed to update award" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "DELETE FROM award WHERE award_id = ? AND company_id = ?",
      [id, companyId]
    );

    return NextResponse.json({ message: "Deleted" });
  } catch (error) {
    console.error("Failed to delete award:", error);
    return NextResponse.json({ message: "Failed to delete award" }, { status: 500 });
  } finally {
    connection.release();
  }
}
