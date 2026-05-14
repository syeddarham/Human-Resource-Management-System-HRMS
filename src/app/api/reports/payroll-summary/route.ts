import { NextResponse } from "next/server";
import { getAuthSession, getCompanyId } from "@/lib/api-helpers";
import pool from "@/lib/db";

export const runtime = "nodejs";

/**
 * GET /api/reports/payroll-summary?period_id=X
 *
 * ─── STORED PROCEDURE USE-CASE ─────────────────────────────────────────────
 * This endpoint calls the MySQL stored procedure `GetPayrollSummary`.
 * The procedure encapsulates complex aggregation logic (totaling allowances,
 * deductions, and net pay per employee for a payroll period) inside the DB.
 *
 * Stored Procedure DDL (run once in MySQL):
 *
 *   DELIMITER $$
 *   CREATE PROCEDURE GetPayrollSummary(IN p_company_id INT, IN p_period_id INT)
 *   BEGIN
 *     SELECT
 *       e.employee_id,
 *       CONCAT(e.first_name, ' ', e.last_name)     AS employee_name,
 *       e.basic_salary,
 *       COALESCE(a.total_allowances, 0)             AS total_allowances,
 *       COALESCE(d.total_deductions, 0)             AS total_deductions,
 *       (e.basic_salary
 *         + COALESCE(a.total_allowances, 0)
 *         - COALESCE(d.total_deductions, 0))        AS net_pay
 *     FROM employee e
 *     LEFT JOIN (
 *       SELECT employee_id, SUM(amount) AS total_allowances
 *       FROM payslip_allowance
 *       WHERE period_id = p_period_id
 *       GROUP BY employee_id
 *     ) a ON a.employee_id = e.employee_id
 *     LEFT JOIN (
 *       SELECT employee_id, SUM(amount) AS total_deductions
 *       FROM payslip_deduction
 *       WHERE period_id = p_period_id
 *       GROUP BY employee_id
 *     ) d ON d.employee_id = e.employee_id
 *     WHERE e.company_id = p_company_id
 *     ORDER BY employee_name;
 *   END$$
 *   DELIMITER ;
 * ───────────────────────────────────────────────────────────────────────────
 */
export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const periodId = searchParams.get("period_id");

  if (!periodId) {
    return NextResponse.json({ message: "period_id query parameter is required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    // Call the stored procedure using CALL statement
    const [results] = await connection.query<any[]>(
      "CALL GetPayrollSummary(?, ?)",
      [companyId, parseInt(periodId)]
    );

    // mysql2 returns procedure results as the first element of the array
    const rows = Array.isArray(results[0]) ? results[0] : results;

    return NextResponse.json(rows);
  } catch (error: any) {
    // If the procedure doesn't exist yet, return a helpful message
    if (error?.code === "ER_SP_DOES_NOT_EXIST") {
      return NextResponse.json(
        {
          message: "Stored procedure 'GetPayrollSummary' does not exist. Please run the setup SQL script first.",
          sql_hint: "Run: /api/reports/setup-db to create it automatically.",
        },
        { status: 503 }
      );
    }
    console.error("Failed to call GetPayrollSummary procedure:", error);
    return NextResponse.json({ message: "Failed to generate payroll summary" }, { status: 500 });
  } finally {
    connection.release();
  }
}
