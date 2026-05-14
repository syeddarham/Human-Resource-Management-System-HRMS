import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

async function getAuthSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>) {
  if (!session) return null;
  if (session.companyId) return session.companyId;
  if (session.userId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query<any[]>(
        "SELECT company_id FROM user_account WHERE user_id = ? LIMIT 1",
        [session.userId]
      );
      return (rows[0]?.company_id as number) ?? null;
    } finally {
      connection.release();
    }
  }
  return null;
}

export async function GET(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search     = searchParams.get("search")      ?? "";
  const locationId = searchParams.get("location_id") ?? "";

  const connection = await pool.getConnection();
  try {
    let q = `
      SELECT d.*, l.name as location_name 
      FROM department d
      LEFT JOIN location l ON d.location_id = l.location_id
      WHERE d.company_id = ?
    `;
    const params: any[] = [companyId];
    if (locationId) { q += " AND d.location_id = ?"; params.push(locationId); }
    if (search)     { q += " AND d.dept_name LIKE ?"; params.push(`%${search}%`); }
    q += " ORDER BY d.dept_name ASC";
    const [rows] = await connection.query<any[]>(q, params);
    return NextResponse.json(rows);
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { dept_name, location_id } = body;
  if (!dept_name) return NextResponse.json({ message: "Department name is required." }, { status: 400 });

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO department (company_id, dept_name, location_id) VALUES (?, ?, ?)",
      [companyId, dept_name, location_id]
    );
    return NextResponse.json({ department_id: result.insertId }, { status: 201 });
  } finally {
    connection.release();
  }
}
