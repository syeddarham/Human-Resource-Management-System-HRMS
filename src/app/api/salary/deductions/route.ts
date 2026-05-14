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

// GET /api/salary/deductions?employee_id=X
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employee_id");
  if (!employeeId) return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query("SELECT * FROM EMPLOYEE_DEDUCTION WHERE employee_id = ?", [employeeId]);
    return NextResponse.json(rows);
  } finally { conn.release(); }
}

// POST /api/salary/deductions
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { employee_id, deduction_type, type, amount } = body;

  if (!employee_id || !deduction_type || !amount) {
    return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "INSERT INTO EMPLOYEE_DEDUCTION (employee_id, deduction_type, type, amount) VALUES (?, ?, ?, ?)",
      [employee_id, deduction_type, type || "Fixed", amount]
    );
    return NextResponse.json({ message: "Deduction added successfully" }, { status: 201 });
  } finally { conn.release(); }
}
