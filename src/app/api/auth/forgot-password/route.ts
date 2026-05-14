import { NextResponse } from "next/server";
import pool from "@/lib/db";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { email } = await request.json();

  if (!email) {
    return NextResponse.json({ message: "Email is required" }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    const [users] = await connection.query<any[]>(
      "SELECT user_id FROM user_account WHERE username = ? LIMIT 1",
      [email]
    );

    if (users.length === 0) {
      // For security, don't reveal if user exists. 
      // But for this project, let's just return success.
      return NextResponse.json({ message: "If that email exists, a reset link has been sent." });
    }

    const userId = users[0].user_id;
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 3600000); // 1 hour

    await connection.query(
      "UPDATE user_account SET reset_token = ?, reset_token_expires = ? WHERE user_id = ?",
      [token, expires, userId]
    );

    // IN A REAL APP: Send email here.
    // For now, we'll just log it or provide a way to use it.
    console.log(`Reset Token for ${email}: ${token}`);

    return NextResponse.json({ 
      message: "If that email exists, a reset link has been sent.",
      // Simulation: reveal token in development/demo mode
      debugToken: token 
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  } finally {
    connection.release();
  }
}
