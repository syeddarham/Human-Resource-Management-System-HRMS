import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

const VALID_CATEGORIES = [
  "document", "award", "termination", "warning", "employment",
  "shift", "complaint", "holiday", "event", "allowance", "deduction", "loan",
  "leave", "promotion", "resignation", "announcement"
];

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

export async function GET(request: Request) {
  const session = await getAuthSession();
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") ?? "";
  const search = searchParams.get("search") ?? "";
  const companyIdParam = searchParams.get("company_id");

  let companyId = await resolveCompanyId(session);

  // If Super Admin, allow overriding companyId via param
  if (session?.roleId === 4 && companyIdParam) {
    companyId = parseInt(companyIdParam);
  }

  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ message: "Invalid category." }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    let q = "SELECT * FROM company_type WHERE company_id = ? AND category = ?";
    const params: any[] = [companyId, category];
    if (search) {
      q += " AND name LIKE ?";
      params.push(`%${search}%`);
    }
    q += " ORDER BY name ASC";
    const [rows] = await connection.query<any[]>(q, params);
    return NextResponse.json(rows);
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { category, name, description, is_required } = body;

  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ message: "Invalid category." }, { status: 400 });
  }
  if (!name?.trim()) {
    return NextResponse.json({ message: "Name is required." }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [result] = await connection.query<any>(
      "INSERT INTO company_type (company_id, category, name, description, is_required) VALUES (?, ?, ?, ?, ?)",
      [companyId, category, name.trim(), description ?? null, is_required ? 1 : 0]
    );
    return NextResponse.json({ type_id: result.insertId }, { status: 201 });
  } finally {
    connection.release();
  }
}
