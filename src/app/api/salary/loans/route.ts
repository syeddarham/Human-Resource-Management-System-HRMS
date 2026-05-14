import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

// GET /api/salary/loans?employee_id=X
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const employeeIdParam = searchParams.get("employee_id");
  
  let targetEmployeeId = employeeIdParam;

  // If employee role (7), override with their own ID
  if (session.roleId === 7) {
    targetEmployeeId = session.employeeId?.toString() || null;
  }

  if (!targetEmployeeId) return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query("SELECT * FROM LOAN WHERE employee_id = ?", [targetEmployeeId]);
    return NextResponse.json(rows);
  } finally { conn.release(); }
}

// POST /api/salary/loans
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  let { employee_id, title, loan_type, amount, start_date, end_date, reason } = body;

  // If employee role (7), force their own ID
  if (session.roleId === 7) {
    employee_id = session.employeeId;
  }

  if (!employee_id || !title || !amount) {
    return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "INSERT INTO LOAN (employee_id, title, loan_type, amount, start_date, end_date, reason) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [employee_id, title, loan_type, amount, start_date, end_date, reason]
    );
    return NextResponse.json({ message: "Loan added successfully" }, { status: 201 });
  } finally { conn.release(); }
}
