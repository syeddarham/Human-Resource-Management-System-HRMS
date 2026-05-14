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

// PUT /api/salary/overtime/[id]
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { title, days, hours, rate, start_date, end_date, status, notes } = body;

  const conn = await pool.getConnection();
  try {
    await conn.query(
      "UPDATE OVERTIME SET title = ?, days = ?, hours = ?, rate = ?, start_date = ?, end_date = ?, status = ?, notes = ? WHERE overtime_id = ?",
      [title, days, hours, rate, start_date, end_date, status, notes, id]
    );
    return NextResponse.json({ message: "Overtime record updated successfully" });
  } finally { conn.release(); }
}

// DELETE /api/salary/overtime/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    await conn.query("DELETE FROM OVERTIME WHERE overtime_id = ?", [id]);
    return NextResponse.json({ message: "Overtime record deleted successfully" });
  } finally { conn.release(); }
}
