import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const session = verifyAuthToken(token);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  return NextResponse.json(session);
}
