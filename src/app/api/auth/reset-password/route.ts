import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { token, password } = await request.json();

  if (!token || !password) {
    return NextResponse.json({ message: "Token and password are required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [users] = await connection.query<any[]>(
      "SELECT user_id FROM user_account WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1",
      [token]
    );

    if (users.length === 0) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 400 });
    }

    const userId = users[0].user_id;
    const hashedPassword = hashPassword(password);

    await connection.query(
      "UPDATE user_account SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL, password_changed_at = NOW() WHERE user_id = ?",
      [hashedPassword, userId]
    );

    return NextResponse.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  } finally {
    connection.release();
  }
}
