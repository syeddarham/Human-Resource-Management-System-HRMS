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
  const { check_in, check_out, notes, status } = body;

  const connection = await pool.getConnection();
  try {
    // Verify attendance exists and belongs to user's company
    const [attRows] = await connection.query<any[]>(
      `SELECT a.attendance_id FROM attendance a
       JOIN employee e ON a.employee_id = e.employee_id
       WHERE a.attendance_id = ? AND e.company_id = ?`,
      [id, companyId]
    );

    if (attRows.length === 0) {
      return NextResponse.json({ message: "Attendance record not found" }, { status: 404 });
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (check_in !== undefined) {
      fields.push("check_in = ?");
      values.push(check_in || null);
    }
    if (check_out !== undefined) {
      fields.push("check_out = ?");
      values.push(check_out || null);
    }
    if (notes !== undefined) {
      fields.push("notes = ?");
      values.push(notes || null);
    }
    if (status !== undefined) {
      fields.push("status = ?");
      values.push(status);
    }

    if (!fields.length) {
      return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    }

    values.push(id);
    await connection.query(`UPDATE attendance SET ${fields.join(", ")} WHERE attendance_id = ?`, values);

    return NextResponse.json({ message: "Updated successfully" });
  } finally {
    connection.release();
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    // Verify attendance exists and belongs to user's company
    const [attRows] = await connection.query<any[]>(
      `SELECT a.attendance_id FROM attendance a
       JOIN employee e ON a.employee_id = e.employee_id
       WHERE a.attendance_id = ? AND e.company_id = ?`,
      [id, companyId]
    );

    if (attRows.length === 0) {
      return NextResponse.json({ message: "Attendance record not found" }, { status: 404 });
    }

    await connection.query("DELETE FROM attendance WHERE attendance_id = ?", [id]);

    return NextResponse.json({ message: "Deleted successfully" });
  } finally {
    connection.release();
  }
}
