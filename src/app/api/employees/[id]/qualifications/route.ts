import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
export const runtime = "nodejs";

// Generic sub-resource handler for employee qualification tables
// Table map: experience | education | skill | language | dependent | supervisor | subordinate
async function auth() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  const s = verifyAuthToken(token);
  if (!s) return null;
  if (s.companyId) return s;
  if (s.userId) {
    const conn = await pool.getConnection();
    try {
      const [r] = await conn.query<any[]>("SELECT company_id FROM user_account WHERE user_id=? LIMIT 1",[s.userId]);
      return { ...s, companyId: r[0]?.company_id ?? null };
    } finally { conn.release(); }
  }
  return s;
}

const TABLE_MAP: Record<string, string> = {
  experience: "employee_experience",
  education:  "employee_education",
  skill:      "employee_skill",
  language:   "employee_language",
  dependent:  "employee_dependent",
  supervisor: "employee_supervisor",
  subordinate:"employee_subordinate",
};

// POST /api/employees/[id]/qualifications?type=experience
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "";
  const table = TABLE_MAP[type];
  if (!table) return NextResponse.json({ message: "Unknown type" }, { status: 400 });

  // Verify employee belongs to company
  const conn = await pool.getConnection();
  try {
    const [emp] = await conn.query<any[]>("SELECT employee_id FROM employee WHERE employee_id=? AND company_id=?",[id, session.companyId]);
    if (!emp.length) return NextResponse.json({ message: "Not found" }, { status: 404 });

    const body = await request.json();
    const fields = Object.keys(body).filter(k => k !== "id");
    const values = fields.map(k => body[k]);
    const sql = `INSERT INTO ${table} (employee_id, ${fields.join(",")}) VALUES (?, ${fields.map(()=>"?").join(",")})`;
    const [r] = await conn.query<any>(sql, [id, ...values]);
    return NextResponse.json({ message: "Added.", id: r.insertId }, { status: 201 });
  } finally { conn.release(); }
}

// PATCH /api/employees/[id]/qualifications?type=experience&rid=5
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "";
  const rid  = searchParams.get("rid");
  const table = TABLE_MAP[type];
  if (!table || !rid) return NextResponse.json({ message: "Bad request" }, { status: 400 });

  const conn = await pool.getConnection();
  try {
    const body = await request.json();
    const sets: string[] = [];
    const vals: any[] = [];
    for (const [k,v] of Object.entries(body)) { sets.push(`${k}=?`); vals.push(v); }
    if (!sets.length) return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    vals.push(rid, id);
    await conn.query(`UPDATE ${table} SET ${sets.join(",")} WHERE id=? AND employee_id=?`, vals);
    return NextResponse.json({ message: "Updated." });
  } finally { conn.release(); }
}

// DELETE /api/employees/[id]/qualifications?type=experience&rid=5
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(_req.url);
  const type = searchParams.get("type") ?? "";
  const rid  = searchParams.get("rid");
  const table = TABLE_MAP[type];
  if (!table || !rid) return NextResponse.json({ message: "Bad request" }, { status: 400 });

  const conn = await pool.getConnection();
  try {
    await conn.query(`DELETE FROM ${table} WHERE id=? AND employee_id=?`, [rid, id]);
    return NextResponse.json({ message: "Deleted." });
  } finally { conn.release(); }
}
