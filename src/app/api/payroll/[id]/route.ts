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
  const { title, frequency, start_date, end_date, pay_date, notes, status } = body;

  const fields: string[] = [];
  const values: any[] = [];

  if (title !== undefined) { fields.push("title = ?"); values.push(title?.trim() ?? null); }
  if (frequency !== undefined) { fields.push("frequency = ?"); values.push(frequency); }
  if (start_date !== undefined) { fields.push("start_date = ?"); values.push(start_date); }
  if (end_date !== undefined) { fields.push("end_date = ?"); values.push(end_date); }
  if (pay_date !== undefined) { fields.push("pay_date = ?"); values.push(pay_date); }
  if (notes !== undefined) { fields.push("notes = ?"); values.push(notes); }
  if (status !== undefined) { fields.push("status = ?"); values.push(status); }

  if (!fields.length) {
    return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `UPDATE payroll_period SET ${fields.join(", ")}
       WHERE period_id = ? AND company_id = ?`,
      [...values, id, companyId]
    );

    return NextResponse.json({ message: "Updated" });
  } catch (error) {
    console.error("Failed to update payroll period:", error);
    return NextResponse.json({ message: "Failed to update payroll period" }, { status: 500 });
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
      "DELETE FROM payroll_period WHERE period_id = ? AND company_id = ?",
      [id, companyId]
    );

    return NextResponse.json({ message: "Deleted" });
  } catch (error) {
    console.error("Failed to delete payroll period:", error);
    return NextResponse.json({ message: "Failed to delete payroll period" }, { status: 500 });
  } finally {
    connection.release();
  }
}
