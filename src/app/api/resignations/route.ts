import { NextResponse } from "next/server";
import { getAuthSession, getCompanyId } from "@/lib/api-helpers";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      `SELECT r.*, 
              CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
              ct.name AS resignation_type
       FROM resignation r
       JOIN employee e ON e.employee_id = r.employee_id
       LEFT JOIN company_type ct ON ct.type_id = r.resignation_type_id
       WHERE r.company_id = ?
       ORDER BY r.resignation_date DESC`,
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load resignations:", error);
    return NextResponse.json({ message: "Failed to load resignations" }, { status: 500 });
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
  const { employee_id, resignation_type_id, resignation_date, last_working_date, notes, status } = body;

  if (!employee_id || !resignation_type_id || !resignation_date) {
    return NextResponse.json({ message: "Employee, resignation type, and date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `INSERT INTO resignation (company_id, employee_id, resignation_type_id, resignation_date, last_working_date, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [companyId, employee_id, resignation_type_id, resignation_date, last_working_date ?? null, notes ?? null, status ?? "Pending"]
    );
    return NextResponse.json({ resignation_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create resignation:", error);
    return NextResponse.json({ message: "Failed to create resignation" }, { status: 500 });
  } finally {
    connection.release();
  }
}
