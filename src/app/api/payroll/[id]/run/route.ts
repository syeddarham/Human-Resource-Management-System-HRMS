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

async function getCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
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

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    const [periodRows] = await connection.query<any[]>(
      "SELECT period_id, company_id, pay_date, status FROM payroll_period WHERE period_id = ? LIMIT 1",
      [id]
    );

    const period = periodRows[0];
    if (!period) {
      return NextResponse.json({ message: "Payroll period not found" }, { status: 404 });
    }

    if (!period.company_id || period.company_id !== companyId) {
      return NextResponse.json({ message: "Payroll period is not linked to your company" }, { status: 403 });
    }

    if (period.status && period.status.toLowerCase() === "processed") {
      return NextResponse.json({ message: "Payroll already processed" }, { status: 400 });
    }

    const [result] = await connection.query<any>(
      `INSERT INTO payslip (employee_id, period_id, basic_salary, generated_on)
       SELECT e.employee_id, ?, e.basic_salary, COALESCE(?, CURDATE())
       FROM employee e
       WHERE e.company_id = ?
         AND (e.status IS NULL OR LOWER(e.status) = 'active')
         AND NOT EXISTS (
           SELECT 1 FROM payslip p
           WHERE p.period_id = ? AND p.employee_id = e.employee_id
         )`,
      [id, period.pay_date, companyId, id]
    );

    await connection.query(
      "UPDATE payroll_period SET status = ? WHERE period_id = ? AND company_id = ?",
      ["Processed", id, companyId]
    );

    return NextResponse.json({ message: "Payroll processed", created: result.affectedRows ?? 0 });
  } catch (error) {
    console.error("Run payroll error:", error);
    return NextResponse.json({ message: "Failed to run payroll" }, { status: 500 });
  } finally {
    connection.release();
  }
}
