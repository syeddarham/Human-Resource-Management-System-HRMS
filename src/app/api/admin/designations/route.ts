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
  const search       = searchParams.get("search")        ?? "";
  const departmentId = searchParams.get("department_id") ?? "";

  const connection = await pool.getConnection();
  try {
    let q = `
      SELECT des.*, d.dept_name as department_name, l.name as location_name 
      FROM designation des
      JOIN department d ON des.department_id = d.department_id
      JOIN location l ON des.location_id = l.location_id
      WHERE des.company_id = ?
    `;
    const params: any[] = [companyId];
    if (departmentId) { q += " AND des.department_id = ?"; params.push(departmentId); }
    if (search)       { q += " AND des.designation_name LIKE ?"; params.push(`%${search}%`); }
    q += " ORDER BY des.designation_name ASC";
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
  const { designation_name, department_id, location_id } = body;
  
  if (!designation_name || !department_id || !location_id) {
    return NextResponse.json({ message: "Name, Location, and Department are required." }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO designation (company_id, designation_name, department_id, location_id) VALUES (?, ?, ?, ?)",
      [companyId, designation_name, department_id, location_id]
    );
    return NextResponse.json({ designation_id: result.insertId }, { status: 201 });
  } finally {
    connection.release();
  }
}
