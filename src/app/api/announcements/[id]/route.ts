import { NextResponse } from "next/server";
import { getAuthSession, getCompanyId } from "@/lib/api-helpers";
import pool from "@/lib/db";

export const runtime = "nodejs";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  if (session.roleId !== 4 && session.roleId !== 6) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  const { title, type, start_date, end_date, description } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE announcement SET title = ?, type = ?, start_date = ?, end_date = ?, description = ? WHERE announcement_id = ? AND company_id = ?",
      [title, type, start_date, end_date, description ?? null, id, companyId]
    );
    return NextResponse.json({ message: "Announcement updated successfully" });
  } catch (error) {
    console.error("Failed to update announcement:", error);
    return NextResponse.json({ message: "Failed to update announcement" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  if (session.roleId !== 4 && session.roleId !== 6) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    await connection.query("DELETE FROM announcement WHERE announcement_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Announcement deleted successfully" });
  } catch (error) {
    console.error("Failed to delete announcement:", error);
    return NextResponse.json({ message: "Failed to delete announcement" }, { status: 500 });
  } finally {
    connection.release();
  }
}
