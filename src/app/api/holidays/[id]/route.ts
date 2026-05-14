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
  const { name, type, start_date, end_date, description } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE holiday SET name = ?, type = ?, start_date = ?, end_date = ?, description = ? WHERE holiday_id = ? AND company_id = ?",
      [name, type, start_date, end_date, description ?? null, id, companyId]
    );
    return NextResponse.json({ message: "Holiday updated successfully" });
  } catch (error) {
    console.error("Failed to update holiday:", error);
    return NextResponse.json({ message: "Failed to update holiday" }, { status: 500 });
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
    await connection.query("DELETE FROM holiday WHERE holiday_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Holiday deleted successfully" });
  } catch (error) {
    console.error("Failed to delete holiday:", error);
    return NextResponse.json({ message: "Failed to delete holiday" }, { status: 500 });
  } finally {
    connection.release();
  }
}
