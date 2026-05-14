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

// GET /api/employees/[id] — full detail
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query<any[]>("SELECT * FROM employee WHERE employee_id = ? AND company_id = ? LIMIT 1", [id, companyId]);
    if (!rows.length) return NextResponse.json({ message: "Not found" }, { status: 404 });
    const emp = rows[0];

    const [ec]   = await conn.query<any[]>("SELECT * FROM emergency_contact WHERE employee_id = ? LIMIT 1", [id]);
    const [exp]  = await conn.query<any[]>("SELECT * FROM employee_experience WHERE employee_id = ?", [id]);
    const [edu]  = await conn.query<any[]>("SELECT * FROM employee_education WHERE employee_id = ?", [id]);
    const [skl]  = await conn.query<any[]>("SELECT * FROM employee_skill WHERE employee_id = ?", [id]);
    const [lng]  = await conn.query<any[]>("SELECT * FROM employee_language WHERE employee_id = ?", [id]);
    const [dep]  = await conn.query<any[]>("SELECT * FROM employee_dependent WHERE employee_id = ?", [id]);
    const [docs] = await conn.query<any[]>("SELECT * FROM employee_document WHERE employee_id = ?", [id]);
    const [sups] = await conn.query<any[]>(`
      SELECT es.*, CONCAT(e.first_name,' ',e.last_name) AS supervisor_name
      FROM employee_supervisor es
      JOIN employee e ON e.employee_id = es.supervisor_employee_id
      WHERE es.employee_id = ?`, [id]);
    const [subs] = await conn.query<any[]>(`
      SELECT esb.*, CONCAT(e.first_name,' ',e.last_name) AS subordinate_name
      FROM employee_subordinate esb
      JOIN employee e ON e.employee_id = esb.subordinate_employee_id
      WHERE esb.employee_id = ?`, [id]);

    return NextResponse.json({
      ...emp,
      emergency_contact: ec[0] ?? null,
      experience: exp,
      education: edu,
      skills: skl,
      languages: lng,
      dependents: dep,
      documents: docs,
      supervisors: sups,
      subordinates: subs,
    });
  } finally { conn.release(); }
}

// PATCH /api/employees/[id]
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const conn = await pool.getConnection();
  try {
    const [owned] = await conn.query<any[]>("SELECT employee_id, user_id FROM employee WHERE employee_id = ? AND company_id = ?", [id, companyId]);
    if (!owned.length) return NextResponse.json({ message: "Not found" }, { status: 404 });

    const allowed = [
      "first_name","last_name","dob","gender","email","phone","hire_date","status",
      "department_id","location_id","designation_id","employment_type_id","shift_type_id","user_id",
      "address_line1","address_line2","city","state","country","postal_code",
      "bank_name","account_holder","account_number","bank_code","bank_branch","tax_payer_id",
      "basic_salary","hours_per_day","days_per_week","rate_per_hour",
    ];
    const sets: string[] = [];
    const vals: any[] = [];
    for (const k of allowed) {
      if (body[k] !== undefined) { sets.push(`${k} = ?`); vals.push(body[k]); }
    }
    if (sets.length) {
      vals.push(id);
      await conn.query(`UPDATE employee SET ${sets.join(",")} WHERE employee_id = ?`, vals);
    }

    // Unlink old user if changing
    if (body.user_id !== undefined && owned[0].user_id !== body.user_id) {
      if (owned[0].user_id) {
        await conn.query("UPDATE user_account SET employee_id = NULL WHERE user_id = ?", [owned[0].user_id]);
      }
      if (body.user_id) {
        await conn.query("UPDATE user_account SET employee_id = ? WHERE user_id = ? AND company_id = ?", [id, body.user_id, companyId]);
      }
    }

    // Emergency contact upsert
    if (body.emergency_name !== undefined) {
      const [ec] = await conn.query<any[]>("SELECT contact_id FROM emergency_contact WHERE employee_id = ? LIMIT 1", [id]);
      if (ec.length) {
        await conn.query("UPDATE emergency_contact SET name=?,relationship=?,phone=? WHERE employee_id=?",
          [body.emergency_name, body.emergency_relationship ?? null, body.emergency_phone ?? null, id]);
      } else {
        await conn.query("INSERT INTO emergency_contact (employee_id,name,relationship,phone) VALUES (?,?,?,?)",
          [id, body.emergency_name, body.emergency_relationship ?? null, body.emergency_phone ?? null]);
      }
    }

    return NextResponse.json({ message: "Employee updated." });
  } finally { conn.release(); }
}

// DELETE /api/employees/[id]
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [owned] = await conn.query<any[]>("SELECT employee_id, user_id FROM employee WHERE employee_id = ? AND company_id = ?", [id, companyId]);
    if (!owned.length) return NextResponse.json({ message: "Not found" }, { status: 404 });

    if (owned[0].user_id) {
      await conn.query("UPDATE user_account SET employee_id = NULL WHERE user_id = ?", [owned[0].user_id]);
    }
    // Cascade delete related data
    for (const tbl of ["emergency_contact","employee_experience","employee_education","employee_skill","employee_language","employee_dependent","employee_supervisor","employee_subordinate","employee_document"]) {
      await conn.query(`DELETE FROM ${tbl} WHERE employee_id = ?`, [id]);
    }
    await conn.query("DELETE FROM employee WHERE employee_id = ?", [id]);
    return NextResponse.json({ message: "Employee deleted." });
  } finally { conn.release(); }
}
