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
  const { employee_id, resignation_type_id, resignation_date, last_working_date, notes, status } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      `UPDATE resignation 
       SET employee_id = ?, resignation_type_id = ?, resignation_date = ?, last_working_date = ?, notes = ?, status = ?
       WHERE resignation_id = ? AND company_id = ?`,
      [employee_id, resignation_type_id, resignation_date, last_working_date ?? null, notes ?? null, status, id, companyId]
    );
    return NextResponse.json({ message: "Resignation updated successfully" });
  } catch (error) {
    console.error("Failed to update resignation:", error);
    return NextResponse.json({ message: "Failed to update resignation" }, { status: 500 });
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
    await connection.query("DELETE FROM resignation WHERE resignation_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Resignation deleted successfully" });
  } catch (error) {
    console.error("Failed to delete resignation:", error);
    return NextResponse.json({ message: "Failed to delete resignation" }, { status: 500 });
  } finally {
    connection.release();
  }
}
