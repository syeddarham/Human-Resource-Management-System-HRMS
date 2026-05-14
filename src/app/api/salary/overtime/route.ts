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

// GET /api/salary/overtime?employee_id=X
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employee_id");
  if (!employeeId) return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query("SELECT * FROM OVERTIME WHERE employee_id = ?", [employeeId]);
    return NextResponse.json(rows);
  } finally { conn.release(); }
}

// POST /api/salary/overtime
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { employee_id, title, days, hours, rate, start_date, end_date, status, notes } = body;

  if (!employee_id || !title || !rate) {
    return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "INSERT INTO OVERTIME (employee_id, title, days, hours, rate, start_date, end_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [employee_id, title, days, hours, rate, start_date, end_date, status || "Active", notes]
    );
    return NextResponse.json({ message: "Overtime record added successfully" }, { status: 201 });
  } finally { conn.release(); }
}
