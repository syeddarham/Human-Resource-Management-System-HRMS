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

// PUT /api/salary/loans/[id]
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { title, loan_type, amount, start_date, end_date, reason } = body;

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "UPDATE LOAN SET title = ?, loan_type = ?, amount = ?, start_date = ?, end_date = ?, reason = ? WHERE loan_id = ?",
      [title, loan_type, amount, start_date, end_date, reason, id]
    );
    return NextResponse.json({ message: "Loan updated successfully" });
  } finally { conn.release(); }
}

// DELETE /api/salary/loans/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    await conn.query("DELETE FROM LOAN WHERE loan_id = ?", [id]);
    return NextResponse.json({ message: "Loan deleted successfully" });
  } finally { conn.release(); }
}
