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

export async function GET() {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      `SELECT period_id, title, frequency, start_date, end_date, pay_date, notes, status
       FROM payroll_period
       WHERE company_id = ?
       ORDER BY start_date DESC, period_id DESC`,
      [companyId]
    );

    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load payroll periods:", error);
    return NextResponse.json({ message: "Failed to load payroll periods" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  const { title, frequency, start_date, end_date, pay_date, notes } = body;

  if (!title?.trim() || !frequency || !start_date || !end_date || !pay_date) {
    return NextResponse.json({ message: "Title, frequency, start/end dates, and pay date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `INSERT INTO payroll_period (company_id, title, frequency, start_date, end_date, pay_date, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)` ,
      [companyId, title.trim(), frequency, start_date, end_date, pay_date, notes ?? null, "Draft"]
    );

    return NextResponse.json({ period_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create payroll period:", error);
    return NextResponse.json({ message: "Failed to create payroll period" }, { status: 500 });
  } finally {
    connection.release();
  }
}
