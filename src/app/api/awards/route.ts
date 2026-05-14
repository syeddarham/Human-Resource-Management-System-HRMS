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
      `SELECT a.award_id,
              a.employee_id,
              a.award_type_id,
              a.award_date,
              a.notes,
              a.status,
              CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
              ct.name AS award_type
       FROM award a
       JOIN employee e ON e.employee_id = a.employee_id
       JOIN company_type ct ON ct.type_id = a.award_type_id
       WHERE a.company_id = ?
       ORDER BY a.award_date DESC, a.award_id DESC`,
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load awards:", error);
    return NextResponse.json({ message: "Failed to load awards" }, { status: 500 });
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
  const { employee_id, award_type_id, award_date, notes, status } = body;

  if (!employee_id || !award_type_id || !award_date) {
    return NextResponse.json({ message: "Employee, award type, and award date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `INSERT INTO award (company_id, employee_id, award_type_id, award_date, notes, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [companyId, employee_id, award_type_id, award_date, notes ?? null, status ?? "Active"]
    );

    return NextResponse.json({ award_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create award:", error);
    return NextResponse.json({ message: "Failed to create award" }, { status: 500 });
  } finally {
    connection.release();
  }
}
