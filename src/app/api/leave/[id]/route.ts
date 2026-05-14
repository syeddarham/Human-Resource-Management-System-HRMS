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
  const { employee_id, leave_type_id, start_date, end_date, reason, status } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      `UPDATE leave_request 
       SET employee_id = ?, leave_type_id = ?, start_date = ?, end_date = ?, reason = ?, status = ?
       WHERE leave_id = ? AND company_id = ?`,
      [employee_id, leave_type_id, start_date || null, end_date || null, reason || null, status, id, companyId]
    );

    return NextResponse.json({ message: "Leave updated successfully" });
  } catch (error) {
    console.error("Failed to update leave:", error);
    return NextResponse.json({ message: "Failed to update leave" }, { status: 500 });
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
    await connection.query(
      "DELETE FROM leave_request WHERE leave_id = ? AND company_id = ?",
      [id, companyId]
    );
    return NextResponse.json({ message: "Leave deleted successfully" });
  } catch (error) {
    console.error("Failed to delete leave:", error);
    return NextResponse.json({ message: "Failed to delete leave" }, { status: 500 });
  } finally {
    connection.release();
  }
}
