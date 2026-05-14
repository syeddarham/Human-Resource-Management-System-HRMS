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
  const report = searchParams.get("report");

  const connection = await pool.getConnection();
  try {
    // ─── SUBQUERY USE-CASE ──────────────────────────────────────────────────
    // When report=no-pending-leave, we return employees who have NO pending
    // leave requests. This uses a correlated subquery (NOT IN) to identify
    // employees absent from the pending-leave set.
    if (report === "no-pending-leave") {
      const [rows] = await connection.query<any[]>(
        `SELECT e.employee_id,
                CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                e.email,
                e.status
         FROM employee e
         WHERE e.company_id = ?
           AND e.employee_id NOT IN (
             -- SUBQUERY: employee_ids that have at least one Pending leave
             SELECT l.employee_id
             FROM leave_request l
             WHERE l.company_id = ?
               AND l.status = 'Pending'
           )
         ORDER BY employee_name ASC`,
        [companyId, companyId]
      );
      return NextResponse.json(rows);
    }
    // ────────────────────────────────────────────────────────────────────────

    let query = `SELECT l.leave_id,
                l.employee_id,
                l.leave_type_id,
                l.start_date,
                l.end_date,
                l.reason,
                l.status,
                l.applied_on,
                CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                ct.name AS leave_type
         FROM leave_request l
         JOIN employee e ON e.employee_id = l.employee_id
         LEFT JOIN company_type ct ON ct.type_id = l.leave_type_id
         WHERE l.company_id = ?`;
    
    const params: any[] = [companyId];

    if (session.roleId === 7) {
      query += " AND l.employee_id = ?";
      params.push(session.employeeId);
    }

    query += " ORDER BY l.applied_on DESC, l.leave_id DESC";

    const [rows] = await connection.query<any[]>(query, params);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Failed to load leaves:", error);
    return NextResponse.json({ message: "Failed to load leaves" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  let { employee_id, leave_type_id, start_date, end_date, reason, status } = body;

  // If employee, force their own ID and "Pending" status
  if (session.roleId === 7) {
    employee_id = session.employeeId;
    status = "Pending";
  }

  if (!employee_id || !leave_type_id || !start_date || !end_date) {
    return NextResponse.json({ message: "Employee, leave type, start date, and end date are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      `INSERT INTO leave_request (company_id, employee_id, leave_type_id, start_date, end_date, reason, status, applied_on)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())`,
      [companyId, employee_id, leave_type_id, start_date || null, end_date || null, reason || null, status || "Pending"]
    );

    return NextResponse.json({ leave_id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Failed to create leave:", error);
    return NextResponse.json({ message: "Failed to create leave" }, { status: 500 });
  } finally {
    connection.release();
  }
}
