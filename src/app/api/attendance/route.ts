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

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employee_id");
  const workDate = searchParams.get("work_date");

  const connection = await pool.getConnection();
  try {
    let query = `
      SELECT a.*,
             COALESCE(NULLIF(CONCAT_WS(' ', e.first_name, e.last_name), ''), e.email, e.employee_code, CONCAT('Employee #', e.employee_id)) AS employee_name
      FROM attendance a
      JOIN employee e ON a.employee_id = e.employee_id
      WHERE e.company_id = ?
    `;
    const params: any[] = [companyId];

    let effectiveEmployeeId = employeeId;
    if (session.roleId === 7) {
      effectiveEmployeeId = session.employeeId?.toString() || null;
    }

    if (effectiveEmployeeId) {
      query += " AND a.employee_id = ?";
      params.push(parseInt(effectiveEmployeeId));
    }
    if (workDate) {
      query += " AND a.work_date = ?";
      params.push(workDate);
    }

    query += " ORDER BY a.work_date DESC, a.employee_id ASC";

    const [rows] = await connection.query<any[]>(query, params);
    return NextResponse.json(rows);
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
  const { employee_id, work_date, check_in, check_out, notes, status } = body;

  if (!employee_id || !work_date) {
    return NextResponse.json({ message: "Employee and work date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    // Verify employee belongs to company
    const [empRows] = await connection.query<any[]>(
      "SELECT employee_id FROM employee WHERE employee_id = ? AND company_id = ? LIMIT 1",
      [employee_id, companyId]
    );

    if (empRows.length === 0) {
      return NextResponse.json({ message: "Employee not found" }, { status: 404 });
    }

    const [result] = await connection.query<any>(
      `INSERT INTO attendance (employee_id, work_date, check_in, check_out, notes, status, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [employee_id, work_date, check_in || null, check_out || null, notes || null, status || "Present", "Manual"]
    );

    return NextResponse.json({ attendance_id: result.insertId }, { status: 201 });
  } finally {
    connection.release();
  }
}
