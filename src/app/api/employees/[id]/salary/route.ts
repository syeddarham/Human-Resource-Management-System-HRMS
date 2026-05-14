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

// PATCH /api/employees/[id]/salary
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { basic_salary } = body;

  if (basic_salary === undefined) {
    return NextResponse.json({ message: "Basic salary is required" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.query("UPDATE employee SET basic_salary = ? WHERE employee_id = ?", [basic_salary, id]);
    return NextResponse.json({ message: "Basic salary updated successfully" });
  } finally { conn.release(); }
}
