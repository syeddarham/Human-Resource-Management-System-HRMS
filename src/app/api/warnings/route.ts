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
      `SELECT w.*, CONCAT(e.first_name, ' ', e.last_name) AS employee_name
       FROM warning w
       JOIN employee e ON e.employee_id = w.employee_id
       WHERE w.company_id = ?
       ORDER BY w.warning_date DESC`,
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load warnings:", error);
    return NextResponse.json({ message: "Failed to load warnings" }, { status: 500 });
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
  const { employee_id, type, warning_date, subject, description, status } = body;

  if (!employee_id || !type || !warning_date || !subject) {
    return NextResponse.json({ message: "Employee, type, date, and subject are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO warning (company_id, employee_id, type, warning_date, subject, description, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [companyId, employee_id, type, warning_date, subject, description ?? null, status ?? "Active"]
    );
    return NextResponse.json({ warning_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create warning:", error);
    return NextResponse.json({ message: "Failed to create warning" }, { status: 500 });
  } finally {
    connection.release();
  }
}
