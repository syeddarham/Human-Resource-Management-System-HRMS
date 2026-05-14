import { NextResponse } from "next/server";
import { getAuthSession, getCompanyId } from "@/lib/api-helpers";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const employeeIdParam = searchParams.get("employee_id");

  let targetEmployeeId = employeeIdParam;

  // If employee role (7), enforce their own ID
  if (session.roleId === 7) {
    targetEmployeeId = session.employeeId?.toString() || null;
  }

  if (!targetEmployeeId) {
    return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      `SELECT p.*,
              pp.title AS period_title,
              pp.start_date,
              pp.end_date,
              pp.pay_date
       FROM payslip p
       JOIN payroll_period pp ON p.period_id = pp.period_id
       WHERE p.employee_id = ? AND pp.company_id = ?
       ORDER BY pp.pay_date DESC`,
      [targetEmployeeId, companyId]
    );

    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load payslips:", error);
    return NextResponse.json({ message: "Failed to load payslips" }, { status: 500 });
  } finally {
    connection.release();
  }
}
