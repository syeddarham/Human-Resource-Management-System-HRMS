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

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const body = await request.json();
  const { title, type, start_date, end_date, location, description } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE event SET title = ?, type = ?, start_date = ?, end_date = ?, location = ?, description = ? WHERE event_id = ? AND company_id = ?",
      [title, type, start_date, end_date, location ?? null, description ?? null, id, companyId]
    );
    return NextResponse.json({ message: "Event updated successfully" });
  } catch (error) {
    console.error("Failed to update event:", error);
    return NextResponse.json({ message: "Failed to update event" }, { status: 500 });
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

  const companyId = await getCompanyId(session);
  if (!companyId) return NextResponse.json({ message: "No company assigned" }, { status: 403 });

  const connection = await pool.getConnection();
  try {
    await connection.query("DELETE FROM event WHERE event_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error("Failed to delete event:", error);
    return NextResponse.json({ message: "Failed to delete event" }, { status: 500 });
  } finally {
    connection.release();
  }
}
