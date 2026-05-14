import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const session = verifyAuthToken(token);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>(
      "SELECT full_name, username FROM user_account WHERE user_id = ? LIMIT 1",
      [session.userId]
    );

    const user = rows[0] ?? {};
    return NextResponse.json({
      fullName: user.full_name || session.username,
      email: user.username || session.username,
      roleName: session.roleName,
    });
  } finally {
    connection.release();
  }
}
