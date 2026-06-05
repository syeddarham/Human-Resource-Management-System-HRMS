import { hashPassword, verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";

type RegisterPayload = {
  companyName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
};

async function checkSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return false;
  const payload = verifyAuthToken(token);
  if (!payload) return false;
  // Accept either the role name OR roleId=4 to be resilient to DB name variations
  return (
    payload.roleName === "Super Admin" ||
    payload.roleName === "super admin" ||
    payload.roleName === "SuperAdmin" ||
    payload.roleId === 4
  );
}

async function getUserAccountColumns(
  connection: Awaited<ReturnType<typeof pool.getConnection>>
) {
  const [rows] = await connection.query<any[]>("DESCRIBE USER_ACCOUNT");
  return new Set(rows.map((row) => String(row.Field)));
}

async function ensureRole(
  connection: Awaited<ReturnType<typeof pool.getConnection>>,
  roleName: string
) {
  const [existingRows] = await connection.query<any[]>(
    "SELECT role_id FROM ROLE WHERE role_name = ? LIMIT 1",
    [roleName]
  );

  if (existingRows.length > 0) {
    return existingRows[0].role_id as number;
  }

  const [insertResult] = await connection.query<any>(
    "INSERT INTO ROLE (role_name, description) VALUES (?, ?)",
    [roleName, `${roleName} access role`]
  );

  return insertResult.insertId as number;
}

export async function GET(request: Request) {
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any[]>("SELECT * FROM company ORDER BY created_at DESC");
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ message: "Unable to fetch companies" }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function POST(request: Request) {
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const payload = (await request.json()) as RegisterPayload;
  const companyName = payload.companyName?.trim() ?? "";
  const firstName = payload.firstName?.trim() ?? "";
  const lastName = payload.lastName?.trim() ?? "";
  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";

  if (!companyName || !firstName || !lastName || !email || !password) {
    return NextResponse.json(
      { message: "Company name, first name, last name, email, and password are required." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { message: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const userAccountColumns = await getUserAccountColumns(connection);

    const [existingAccountRows] = await connection.query<any[]>(
      "SELECT user_id FROM USER_ACCOUNT WHERE username = ? LIMIT 1",
      [email]
    );

    if (existingAccountRows.length > 0) {
      await connection.rollback();
      return NextResponse.json(
        { message: "An account with this email already exists." },
        { status: 409 }
      );
    }


    const [companyInsertResult] = await connection.query<any>(
      "INSERT INTO company (company_name, email) VALUES (?, ?)",
      [companyName, email]
    );
    const companyId = companyInsertResult.insertId as number;

    // Admin is created as a user-only account (not an employee).
    // They can be linked to an employee profile later from /dashboard/employees.
    const roleId = await ensureRole(connection, "Admin");
    const passwordHash = hashPassword(password);
    const fullName = `${firstName} ${lastName}`.trim();

    const accountColumns = ["full_name", "username", "password_hash", "role_id", "is_active", "company_id"];
    const accountValues: any[] = [fullName, email, passwordHash, roleId, true, companyId];

    if (userAccountColumns.has("must_change_password")) {
      accountColumns.push("must_change_password");
      accountValues.push(false);
    }

    if (userAccountColumns.has("password_changed_at")) {
      accountColumns.push("password_changed_at");
      const now = new Date();
      const mysqlDatetime = now.toISOString().slice(0, 19).replace("T", " ");
      accountValues.push(mysqlDatetime);
    }

    await connection.query<any>(
      `INSERT INTO USER_ACCOUNT (${accountColumns.join(", ")}) VALUES (${accountColumns.map(() => "?").join(", ")})`,
      accountValues
    );

    await connection.commit();

    return NextResponse.json(
      {
        message: "Company and Admin Account created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    await connection.rollback();
    console.error("Creation failed:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unable to create the company right now.",
      },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
