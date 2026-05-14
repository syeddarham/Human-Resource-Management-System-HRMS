import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export async function resolveCompanyId(session: ReturnType<typeof verifyAuthToken>): Promise<number | null> {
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

// GET /api/employees — list with search
export async function GET(request: Request) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") ?? "";
  const dept   = searchParams.get("dept")   ?? "";
  const loc    = searchParams.get("loc")    ?? "";

  const conn = await pool.getConnection();
  try {
    let sql = `
      SELECT
        e.employee_id, e.employee_code, e.company_id, e.profile_image, e.first_name, e.last_name,
        COALESCE(NULLIF(CONCAT_WS(' ', e.first_name, e.last_name), ''), e.email, e.employee_code, CONCAT('Employee #', e.employee_id)) AS full_name,
        e.email, e.phone, e.hire_date, e.status, e.gender, e.dob, e.basic_salary,
        d.dept_name AS department_name,
        l.name AS location_name,
        dsg.designation_name,
        ua.full_name AS user_name
      FROM employee e
      LEFT JOIN department d   ON d.department_id = e.department_id
      LEFT JOIN location l     ON l.location_id   = e.location_id
      LEFT JOIN designation dsg ON dsg.designation_id = e.designation_id
      LEFT JOIN user_account ua ON ua.user_id = e.user_id
      WHERE e.company_id = ?`;
    const params: any[] = [companyId];

    if (search) { sql += " AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.email LIKE ? OR e.employee_code LIKE ?)"; params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
    if (dept)   { sql += " AND e.department_id = ?"; params.push(dept); }
    if (loc)    { sql += " AND e.location_id = ?";   params.push(loc); }

    sql += " ORDER BY e.employee_id DESC";
    const [rows] = await conn.query<any[]>(sql, params);
    return NextResponse.json(rows);
  } finally { conn.release(); }
}

// POST /api/employees — create
export async function POST(request: Request) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const conn = await pool.getConnection();
  try {
    // Generate employee code from prefix
    const [prefixRows] = await conn.query<any[]>("SELECT employee_id_prefix FROM company WHERE company_id = ? LIMIT 1", [companyId]);
    const prefix = prefixRows[0]?.employee_id_prefix ?? "EMP";
    const [countRows] = await conn.query<any[]>("SELECT COUNT(*) AS cnt FROM employee WHERE company_id = ?", [companyId]);
    const next = String((countRows[0]?.cnt ?? 0) + 1).padStart(4, "0");
    const employeeCode = `${prefix}-${next}`;

    const [result] = await conn.query<any>(
      `INSERT INTO employee (
        employee_code, user_id, first_name, last_name, dob, gender, email, phone,
        hire_date, status, department_id, location_id, designation_id,
        employment_type_id, shift_type_id, company_id,
        address_line1, address_line2, city, state, country, postal_code,
        bank_name, account_holder, account_number, bank_code, bank_branch, tax_payer_id,
        basic_salary, hours_per_day, days_per_week, rate_per_hour
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        employeeCode, body.user_id ?? null,
        body.first_name, body.last_name,
        body.dob ?? null, body.gender ?? null,
        body.email ?? null, body.phone ?? null,
        body.hire_date ?? null, body.status ?? "active",
        body.department_id ?? null, body.location_id ?? null,
        body.designation_id ?? null, body.employment_type_id ?? null,
        body.shift_type_id ?? null, companyId,
        body.address_line1 ?? null, body.address_line2 ?? null,
        body.city ?? null, body.state ?? null, body.country ?? null, body.postal_code ?? null,
        body.bank_name ?? null, body.account_holder ?? null,
        body.account_number ?? null, body.bank_code ?? null,
        body.bank_branch ?? null, body.tax_payer_id ?? null,
        body.basic_salary ?? null, body.hours_per_day ?? 8,
        body.days_per_week ?? 5, body.rate_per_hour ?? null,
      ]
    );
    const empId = result.insertId;

    // Link user_account → employee
    if (body.user_id) {
      await conn.query("UPDATE user_account SET employee_id = ? WHERE user_id = ? AND company_id = ?", [empId, body.user_id, companyId]);
    }

    // Emergency contact
    if (body.emergency_name) {
      await conn.query(
        "INSERT INTO emergency_contact (employee_id, name, relationship, phone) VALUES (?,?,?,?)",
        [empId, body.emergency_name, body.emergency_relationship ?? null, body.emergency_phone ?? null]
      );
    }

    return NextResponse.json({ message: "Employee created.", employee_id: empId, employee_code: employeeCode }, { status: 201 });
  } finally { conn.release(); }
}
