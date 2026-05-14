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

async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
  if (!session) return null;
  if (session.companyId) return session.companyId;
  if (session.userId) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query<any[]>("SELECT company_id FROM user_account WHERE user_id = ? LIMIT 1", [session.userId]);
      return rows[0]?.company_id ?? null;
    } finally { conn.release(); }
  }
  return null;
}

export async function GET() {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const conn = await pool.getConnection();
  try {
    const [prefixRows] = await conn.query<any[]>("SELECT employee_id_prefix FROM company WHERE company_id = ? LIMIT 1", [companyId]);
    const prefix = prefixRows[0]?.employee_id_prefix ?? "EMP";
    
    const [countRows] = await conn.query<any[]>("SELECT COUNT(*) AS cnt FROM employee WHERE company_id = ?", [companyId]);
    const next = String((countRows[0]?.cnt ?? 0) + 1).padStart(4, "0");
    
    return NextResponse.json({ nextCode: `${prefix}-${next}` });
  } finally {
    conn.release();
  }
}
