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
  // Backward compat: old tokens don't have companyId — look it up from DB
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
    const [rows] = await connection.query<any[]>(
      "SELECT * FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    return NextResponse.json(rows[0] ?? {});
  } finally {
    connection.release();
  }
}

export async function PATCH(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const allowed = [
    "company_name", "email", "telephone", "registration_number",
    "address", "city", "state", "country", "zip_code",
    "notes", "tax_type", "tax_number", "logo_url",
    "currency", "currency_symbol", "currency_decimal_places",
    "currency_symbol_position", "currency_decimal_separator",
    "currency_thousands_separator", "currency_show_decimals", "currency_add_space",
    "employee_id_prefix",
  ];
  const fields: string[] = [];
  const values: any[] = [];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }
  if (!fields.length) return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
  values.push(companyId);

  const connection = await pool.getConnection();
  try {
    await connection.query(
      `UPDATE company SET ${fields.join(", ")} WHERE company_id = ?`,
      values
    );
    return NextResponse.json({ message: "Settings saved." });
  } finally {
    connection.release();
  }
}
