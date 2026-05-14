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
  const { employee_id, type, termination_date, notice_date, description, status } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE termination SET employee_id = ?, type = ?, termination_date = ?, notice_date = ?, description = ?, status = ? WHERE termination_id = ? AND company_id = ?",
      [employee_id, type, termination_date || null, notice_date || null, description || null, status, id, companyId]
    );
    return NextResponse.json({ message: "Termination updated successfully" });
  } catch (error) {
    console.error("Failed to update termination:", error);
    return NextResponse.json({ message: "Failed to update termination" }, { status: 500 });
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
    await connection.query("DELETE FROM termination WHERE termination_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Termination deleted successfully" });
  } catch (error) {
    console.error("Failed to delete termination:", error);
    return NextResponse.json({ message: "Failed to delete termination" }, { status: 500 });
  } finally {
    connection.release();
  }
}
