import { NextResponse } from "next/server";
import { getAuthSession, getCompanyId } from "@/lib/api-helpers";
import pool from "@/lib/db";

export const runtime = "nodejs";

/**
 * POST /api/reports/setup-db
 *
 * Admin-only endpoint that creates:
 *
 * 1. ─── STORED PROCEDURE ─────────────────────────────────────────────────
 *    `GetPayrollSummary(p_company_id, p_period_id)`
 *    Aggregates basic salary + allowances - deductions per employee
 *    for a given payroll period. Called by /api/reports/payroll-summary.
 *
 * 2. ─── TRIGGER ──────────────────────────────────────────────────────────
 *    `trg_termination_audit`  (AFTER INSERT on termination)
 *    Every time a termination record is created, this trigger automatically
 *    inserts a row into `termination_audit_log` — capturing who was
 *    terminated, when, and by which company — without any application code
 *    needing to remember to do it. This demonstrates a real-world audit trail.
 *
 *    Audit table DDL (also created by this endpoint if missing):
 *      CREATE TABLE termination_audit_log (
 *        audit_id       INT AUTO_INCREMENT PRIMARY KEY,
 *        termination_id INT          NOT NULL,
 *        employee_id    INT          NOT NULL,
 *        company_id     INT          NOT NULL,
 *        type           VARCHAR(100) NOT NULL,
 *        termination_date DATE       NOT NULL,
 *        logged_at      DATETIME     DEFAULT CURRENT_TIMESTAMP
 *      );
 * ────────────────────────────────────────────────────────────────────────
 */
export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  // Only Admins (role 6) or Super Admins (role 4) may run DB setup
  if (session.roleId !== 4 && session.roleId !== 6) {
    return NextResponse.json({ message: "Forbidden: Admin access required" }, { status: 403 });
  }

  const connection = await pool.getConnection();
  const results: string[] = [];

  try {
    // ── 1. Create audit table if not present ─────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS termination_audit_log (
        audit_id         INT AUTO_INCREMENT PRIMARY KEY,
        termination_id   INT          NOT NULL,
        employee_id      INT          NOT NULL,
        company_id       INT          NOT NULL,
        type             VARCHAR(100) NOT NULL,
        termination_date DATE         NOT NULL,
        logged_at        DATETIME     DEFAULT CURRENT_TIMESTAMP
      )
    `);
    results.push("✅ termination_audit_log table ensured");

    // ── 2. Drop & recreate the TRIGGER ───────────────────────────────────
    await connection.query(`DROP TRIGGER IF EXISTS trg_termination_audit`);
    await connection.query(`
      CREATE TRIGGER trg_termination_audit
      AFTER INSERT ON termination
      FOR EACH ROW
      BEGIN
        INSERT INTO termination_audit_log
          (termination_id, employee_id, company_id, type, termination_date)
        VALUES
          (NEW.termination_id, NEW.employee_id, NEW.company_id, NEW.type, NEW.termination_date);
      END
    `);
    results.push("✅ Trigger trg_termination_audit created (AFTER INSERT on termination)");

    // ── 3. Drop & recreate the STORED PROCEDURE ───────────────────────────
    await connection.query(`DROP PROCEDURE IF EXISTS GetPayrollSummary`);
    await connection.query(`
      CREATE PROCEDURE GetPayrollSummary(IN p_company_id INT, IN p_period_id INT)
      BEGIN
        SELECT
          e.employee_id,
          CONCAT(e.first_name, ' ', e.last_name)      AS employee_name,
          COALESCE(e.basic_salary, 0)                  AS basic_salary,
          COALESCE(a.total_allowances, 0)              AS total_allowances,
          COALESCE(d.total_deductions, 0)              AS total_deductions,
          (COALESCE(e.basic_salary, 0)
            + COALESCE(a.total_allowances, 0)
            - COALESCE(d.total_deductions, 0))         AS net_pay
        FROM employee e
        LEFT JOIN (
          SELECT pa.employee_id, SUM(pa.amount) AS total_allowances
          FROM payslip_allowance pa
          JOIN payslip ps ON ps.payslip_id = pa.payslip_id
          WHERE ps.period_id = p_period_id
          GROUP BY pa.employee_id
        ) a ON a.employee_id = e.employee_id
        LEFT JOIN (
          SELECT pd.employee_id, SUM(pd.amount) AS total_deductions
          FROM payslip_deduction pd
          JOIN payslip ps ON ps.payslip_id = pd.payslip_id
          WHERE ps.period_id = p_period_id
          GROUP BY pd.employee_id
        ) d ON d.employee_id = e.employee_id
        WHERE e.company_id = p_company_id
        ORDER BY employee_name ASC;
      END
    `);
    results.push("✅ Stored Procedure GetPayrollSummary created");

    return NextResponse.json({
      message: "Database objects created successfully",
      details: results,
    });
  } catch (error: any) {
    console.error("DB setup failed:", error);
    return NextResponse.json(
      { message: "Setup failed", error: error?.message },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
