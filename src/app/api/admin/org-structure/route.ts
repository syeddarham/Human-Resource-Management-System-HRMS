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

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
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

export async function GET() {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const connection = await pool.getConnection();
  try {
    // Company info
    const [companyRows] = await connection.query<any[]>(
      "SELECT company_id, company_name, email, city, country, logo_url FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const company = companyRows[0] ?? {};

    // All locations
    const [locations] = await connection.query<any[]>(
      "SELECT location_id, name, city, state, country, phone FROM location WHERE company_id = ? ORDER BY name ASC",
      [companyId]
    );

    // All departments with their designation count
    const [departments] = await connection.query<any[]>(
      `SELECT d.department_id, d.dept_name, d.location_id,
              COUNT(des.designation_id) as designation_count
       FROM department d
       LEFT JOIN designation des ON des.department_id = d.department_id
       WHERE d.company_id = ?
       GROUP BY d.department_id
       ORDER BY d.dept_name ASC`,
      [companyId]
    );

    // Build location → departments map
    const locationMap = locations.map((loc: any) => ({
      ...loc,
      departments: departments.filter((d: any) => d.location_id === loc.location_id),
    }));

    const unassigned = departments.filter((d: any) => !d.location_id);

    return NextResponse.json({ company, locations: locationMap, unassigned_departments: unassigned });
  } finally {
    connection.release();
  }
}
