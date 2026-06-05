import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, createAuthToken, getSessionCookieName, getSessionTtlSeconds } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const session = verifyAuthToken(token);
  const isSuperAdmin =
    session &&
    (session.roleName === "Super Admin" ||
      session.roleName === "super admin" ||
      session.roleName === "SuperAdmin" ||
      session.roleId === 4);

  if (!isSuperAdmin) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { companyId } = await request.json();

  if (!companyId) {
    return NextResponse.json({ message: "Company ID is required" }, { status: 400 });
  }

  const connection = await pool.getConnection();

  try {
    // Prefer a non-Super-Admin active user so impersonation lands in the tenant dashboard.
    const [userRows] = await connection.query<any[]>(
      `SELECT
        ua.user_id,
        ua.employee_id,
        ua.username,
        ua.role_id,
        ua.company_id,
        r.role_name
      FROM user_account ua
      LEFT JOIN role r ON r.role_id = ua.role_id
      WHERE ua.company_id = ?
        AND ua.is_active = 1
        AND COALESCE(r.role_name, '') <> 'Super Admin'
      ORDER BY ua.user_id ASC
      LIMIT 1`,
      [companyId]
    );

    let user = userRows[0];

    if (!user) {
      const [fallbackRows] = await connection.query<any[]>(
        `SELECT
          ua.user_id,
          ua.employee_id,
          ua.username,
          ua.role_id,
          ua.company_id,
          r.role_name
        FROM user_account ua
        LEFT JOIN role r ON r.role_id = ua.role_id
        WHERE ua.company_id = ? AND ua.is_active = 1
        ORDER BY ua.user_id ASC
        LIMIT 1`,
        [companyId]
      );

      user = fallbackRows[0];
    }

    if (!user) {
      return NextResponse.json(
        { message: "No active users found for this company." },
        { status: 404 }
      );
    }

    const newToken = createAuthToken({
      userId: user.user_id,
      username: user.username,
      roleId: user.role_id,
      roleName: user.role_name,
      employeeId: user.employee_id,
      companyId: user.company_id,
    });

    const response = NextResponse.json(
      { message: "Impersonation successful" },
      { status: 200 }
    );

    response.cookies.set({
      name: getSessionCookieName(),
      value: newToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: getSessionTtlSeconds(),
    });

    return response;
  } catch (error) {
    console.error("Impersonation error:", error);
    return NextResponse.json(
      { message: "An error occurred during impersonation" },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
