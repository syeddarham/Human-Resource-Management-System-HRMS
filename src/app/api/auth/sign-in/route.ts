import {
  createAuthToken,
  getSessionCookieName,
  getSessionTtlSeconds,
  verifyPassword,
} from "@/lib/auth";
import pool from "@/lib/db";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type SignInPayload = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  const payload = (await request.json()) as SignInPayload;
  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { message: "Email and password are required." },
      { status: 400 }
    );
  }

  const connection = await pool.getConnection();

  try {
    const [userRows] = await connection.query<any[]>(
      `SELECT
        ua.user_id,
        ua.employee_id,
        ua.username,
        ua.password_hash,
        ua.role_id,
        ua.is_active,
        ua.failed_login_attempts,
        ua.company_id,
        r.role_name
      FROM USER_ACCOUNT ua
      LEFT JOIN ROLE r ON r.role_id = ua.role_id
      WHERE LOWER(ua.username) = ?
      LIMIT 1`,
      [email]
    );

    if (userRows.length === 0) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = userRows[0];

    if (!user.is_active) {
      return NextResponse.json(
        { message: "This account is inactive." },
        { status: 403 }
      );
    }

    const isPasswordValid = verifyPassword(password, user.password_hash);

    if (!isPasswordValid) {
      await connection.query(
        "UPDATE USER_ACCOUNT SET failed_login_attempts = failed_login_attempts + 1 WHERE user_id = ?",
        [user.user_id]
      );

      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    await connection.query(
      `UPDATE USER_ACCOUNT
       SET failed_login_attempts = 0,
           last_login_at = NOW()
       WHERE user_id = ?`,
      [user.user_id]
    );

    const token = createAuthToken({
      userId: user.user_id,
      username: user.username,
      roleId: user.role_id,
      roleName: user.role_name,
      employeeId: user.employee_id,
      companyId: user.company_id,
    });

    const response = NextResponse.json(
      {
        message: "Signed in successfully.",
        user: {
          userId: user.user_id,
          username: user.username,
          roleName: user.role_name,
          employeeId: user.employee_id,
          companyId: user.company_id,
        },
      },
      { status: 200 }
    );

    response.cookies.set({
      name: getSessionCookieName(),
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: getSessionTtlSeconds(),
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to sign in right now." },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}