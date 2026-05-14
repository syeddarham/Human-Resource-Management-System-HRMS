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

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export async function GET() {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      "SELECT working_days FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const raw = rows[0]?.working_days;
    const days = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    return NextResponse.json({ days });
  } finally {
    connection.release();
  }
}

export async function PATCH(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const days: string[] = (body.days ?? []).filter((d: string) => ALL_DAYS.includes(d));

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE company SET working_days = ? WHERE company_id = ?",
      [JSON.stringify(days), companyId]
    );
    return NextResponse.json({ message: "Working days saved." });
  } finally {
    connection.release();
  }
}
