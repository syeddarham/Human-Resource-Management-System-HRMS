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
  const { employee_id, type, complaint_date, complaint_against, title, description, status } = body;

  const connection = await pool.getConnection();
  try {
    await connection.query(
      "UPDATE complaint SET employee_id = ?, type = ?, complaint_date = ?, complaint_against = ?, title = ?, description = ?, status = ? WHERE complaint_id = ? AND company_id = ?",
      [employee_id, type, complaint_date, complaint_against ?? null, title, description ?? null, status, id, companyId]
    );
    return NextResponse.json({ message: "Complaint updated successfully" });
  } catch (error) {
    console.error("Failed to update complaint:", error);
    return NextResponse.json({ message: "Failed to update complaint" }, { status: 500 });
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
    await connection.query("DELETE FROM complaint WHERE complaint_id = ? AND company_id = ?", [id, companyId]);
    return NextResponse.json({ message: "Complaint deleted successfully" });
  } catch (error) {
    console.error("Failed to delete complaint:", error);
    return NextResponse.json({ message: "Failed to delete complaint" }, { status: 500 });
  } finally {
    connection.release();
  }
}
