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
      `SELECT t.*, CONCAT(e.first_name, ' ', e.last_name) AS employee_name
       FROM termination t
       JOIN employee e ON e.employee_id = t.employee_id
       WHERE t.company_id = ?
       ORDER BY t.termination_date DESC`,
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load terminations:", error);
    return NextResponse.json({ message: "Failed to load terminations" }, { status: 500 });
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
  const { employee_id, type, termination_date, notice_date, description, status } = body;

  if (!employee_id || !type || !termination_date) {
    return NextResponse.json({ message: "Employee, type, and termination date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO termination (company_id, employee_id, type, termination_date, notice_date, description, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [companyId, employee_id, type, termination_date || null, notice_date || null, description || null, status || "Active"]
    );
    return NextResponse.json({ termination_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create termination:", error);
    return NextResponse.json({ message: "Failed to create termination" }, { status: 500 });
  } finally {
    connection.release();
  }
}
