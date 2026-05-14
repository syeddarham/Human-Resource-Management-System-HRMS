import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ message: "Registration is disabled." }, { status: 403 });
}