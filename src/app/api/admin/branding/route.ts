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

const DEFAULTS = {
  lightLogo: "",
  darkLogo: "",
  favicon: "",
  titleText: "HRMS Platform",
  footerText: "© 2025 HRMS Platform. All rights reserved.",
  themeColor: "#3B82F6",
  sidebarVariant: "inset",
  sidebarStyle: "plain",
  direction: "ltr",
  themeMode: "light",
};

export async function GET() {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      "SELECT brand_settings, company_name FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const raw = rows[0]?.brand_settings;
    const saved = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    return NextResponse.json({
      ...DEFAULTS,
      ...saved,
      company_name: rows[0]?.company_name ?? "",
    });
  } finally {
    connection.release();
  }
}

export async function PATCH(request: Request) {
  const session = await getAuthSession();
  const companyId = await resolveCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const allowed = ["lightLogo", "darkLogo", "favicon", "titleText", "footerText", "themeColor", "sidebarVariant", "sidebarStyle", "direction", "themeMode"];
  const merged: Record<string, any> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) merged[key] = body[key];
  }

  // Merge with existing settings
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      "SELECT brand_settings FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const existing = rows[0]?.brand_settings;
    const current = existing ? (typeof existing === "string" ? JSON.parse(existing) : existing) : {};
    const updated = { ...current, ...merged };

    await connection.query(
      "UPDATE company SET brand_settings = ? WHERE company_id = ?",
      [JSON.stringify(updated), companyId]
    );
    return NextResponse.json({ message: "Branding saved.", settings: updated });
  } finally {
    connection.release();
  }
}
