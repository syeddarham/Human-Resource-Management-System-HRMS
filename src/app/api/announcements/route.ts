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
      "SELECT * FROM announcement WHERE company_id = ? ORDER BY start_date DESC",
      [companyId]
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load announcements:", error);
    return NextResponse.json({ message: "Failed to load announcements" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  // Just Admin/Super Admin can add
  if (session.roleId !== 4 && session.roleId !== 6) {
    return NextResponse.json({ message: "Forbidden: Only Admins can create announcements" }, { status: 403 });
  }

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  const { title, type, start_date, end_date, description } = body;

  if (!title || !type || !start_date || !end_date) {
    return NextResponse.json({ message: "Title, type, start date, and end date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO announcement (company_id, title, type, start_date, end_date, description) VALUES (?, ?, ?, ?, ?, ?)",
      [companyId, title, type, start_date, end_date, description ?? null]
    );
    return NextResponse.json({ announcement_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create announcement:", error);
    return NextResponse.json({ message: "Failed to create announcement" }, { status: 500 });
  } finally {
    connection.release();
  }
}
