import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

async function checkSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return false;
  const payload = verifyAuthToken(token);
  if (!payload) return false;
  return (
    payload.roleName === "Super Admin" ||
    payload.roleName === "super admin" ||
    payload.roleName === "SuperAdmin" ||
    payload.roleId === 4
  );
}

/** Safely delete from a table, ignoring errors if table/column doesn't exist */
async function safeDelete(conn: any, sql: string, params: any[]) {
  try {
    await conn.query(sql, params);
  } catch (e: any) {
    // ER_NO_SUCH_TABLE (1146), ER_BAD_FIELD_ERROR (1054) — skip silently
    if (e?.errno !== 1146 && e?.errno !== 1054) {
      // Log unexpected errors but don't throw — we still want to continue cleanup
      console.warn(`safeDelete skipped [${e?.code}]: ${sql.slice(0, 80)}`);
    }
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const companyId = parseInt(id);

  if (!companyId || isNaN(companyId)) {
    return NextResponse.json({ message: "Invalid company ID" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    // Disable FK checks for this session so we can delete in any order
    // without worrying about constraint violations between related tables.
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");

    // Get all employee IDs for this company (used to target employee-linked tables)
    const [employees] = await connection.query<any[]>(
      "SELECT employee_id FROM employee WHERE company_id = ?",
      [companyId]
    );
    const employeeIds: number[] = employees.map((e: any) => e.employee_id);

    if (employeeIds.length > 0) {
      const inList = employeeIds.map(() => "?").join(",");

      // Employee-linked tables (keyed by employee_id)
      const empLinkedTables = [
        "emergency_contact",
        "employee_experience",
        "employee_education",
        "employee_skill",
        "employee_language",
        "employee_dependent",
        "employee_supervisor",
        "employee_subordinate",
        "employee_document",
        "attendance",
        "leave_request",
        "termination",
        "resignation",
        "promotion",
        "warning",
        "complaint",
        "award",
        "loan",
        "payslip",
      ];

      for (const tbl of empLinkedTables) {
        await safeDelete(connection, `DELETE FROM ${tbl} WHERE employee_id IN (${inList})`, employeeIds);
      }

      // Delete employees themselves
      await safeDelete(connection, "DELETE FROM employee WHERE company_id = ?", [companyId]);
    }

    // Company-scoped tables (keyed by company_id directly)
    const companyLinkedTables = [
      "payroll_period",
      "payslip",
      "termination",
      "resignation",
      "promotion",
      "warning",
      "complaint",
      "announcement",
      "event",
      "holiday",
      "award",
      "company_type",
      "loan",
      "leave_request",
    ];

    for (const tbl of companyLinkedTables) {
      await safeDelete(connection, `DELETE FROM ${tbl} WHERE company_id = ?`, [companyId]);
    }

    // Delete user accounts
    await safeDelete(connection, "DELETE FROM user_account WHERE company_id = ?", [companyId]);

    // Finally delete the company row
    const [result] = await connection.query<any>(
      "DELETE FROM company WHERE company_id = ?",
      [companyId]
    );

    // Re-enable FK checks
    await connection.query("SET FOREIGN_KEY_CHECKS = 1");

    if (result.affectedRows === 0) {
      return NextResponse.json({ message: "Company not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Company deleted successfully" });
  } catch (error: any) {
    // Always restore FK checks even on error
    try { await connection.query("SET FOREIGN_KEY_CHECKS = 1"); } catch {}
    console.error("Failed to delete company:", error?.message ?? error);
    return NextResponse.json(
      { message: `Failed to delete company: ${error?.message ?? "Unknown error"}` },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
