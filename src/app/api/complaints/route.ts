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
      `SELECT c.*, 
              CONCAT(e1.first_name, ' ', e1.last_name) AS employee_name,
              CONCAT(e2.first_name, ' ', e2.last_name) AS complaint_against_name
       FROM complaint c
       JOIN employee e1 ON e1.employee_id = c.employee_id
       LEFT JOIN employee e2 ON e2.employee_id = c.complaint_against
       WHERE c.company_id = ?
       ORDER BY c.complaint_date DESC`,
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load complaints:", error);
    return NextResponse.json({ message: "Failed to load complaints" }, { status: 500 });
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
  const { employee_id, type, complaint_date, complaint_against, title, description, status } = body;

  if (!employee_id || !type || !complaint_date || !title) {
    return NextResponse.json({ message: "Employee, type, date, and title are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO complaint (company_id, employee_id, type, complaint_date, complaint_against, title, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [companyId, employee_id, type, complaint_date, complaint_against ?? null, title, description ?? null, status ?? "Pending"]
    );
    return NextResponse.json({ complaint_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create complaint:", error);
    return NextResponse.json({ message: "Failed to create complaint" }, { status: 500 });
  } finally {
    connection.release();
  }
}
