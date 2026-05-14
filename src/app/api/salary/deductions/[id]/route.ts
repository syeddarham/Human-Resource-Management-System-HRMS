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

// PUT /api/salary/deductions/[id]
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { deduction_type, type, amount } = body;

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "UPDATE EMPLOYEE_DEDUCTION SET deduction_type = ?, type = ?, amount = ? WHERE emp_deduction_id = ?",
      [deduction_type, type, amount, id]
    );
    return NextResponse.json({ message: "Deduction updated successfully" });
  } finally { conn.release(); }
}

// DELETE /api/salary/deductions/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    await conn.query("DELETE FROM EMPLOYEE_DEDUCTION WHERE emp_deduction_id = ?", [id]);
    return NextResponse.json({ message: "Deduction deleted successfully" });
  } finally { conn.release(); }
}
