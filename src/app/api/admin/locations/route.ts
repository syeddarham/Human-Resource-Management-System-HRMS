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
  const name = searchParams.get("name") ?? "";
  const city = searchParams.get("city") ?? "";
  const country = searchParams.get("country") ?? "";

  const connection = await pool.getConnection();
  try {
    let q = "SELECT * FROM location WHERE company_id = ?";
    const params: any[] = [companyId];
    if (name) { q += " AND name LIKE ?"; params.push(`%${name}%`); }
    if (city) { q += " AND city LIKE ?"; params.push(`%${city}%`); }
    if (country) { q += " AND country LIKE ?"; params.push(`%${country}%`); }
    q += " ORDER BY name ASC";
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
  const { name, city, state, province, zip_code, country, phone, fax, address, notes } = body;
  if (!name) return NextResponse.json({ message: "Name is required." }, { status: 400 });

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `INSERT INTO location (company_id, name, city, state, province, zip_code, country, phone, fax, address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, name, city, state, province, zip_code, country, phone, fax, address, notes]
    );
    return NextResponse.json({ location_id: result.insertId }, { status: 201 });
  } finally {
    connection.release();
  }
}
