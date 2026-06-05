// run with npm run create-admin

import pool from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";

async function createAdmin() {
  // CONFIGURATION: Change these values as needed
  const adminData = {
    fullName: "Admin",
    username: "hrms@gmail.com",
    password: "password123",
    roleName: "Super Admin", // Or "Admin"
    companyId: null,         // Super Admins usually have null company_id, Admins need one
  };

  console.log(`Creating ${adminData.roleName} account...`);

  const connection = await pool.getConnection();
  try {
    // 1. Ensure the role exists and get its ID
    const [roleRows] = await connection.query<any[]>(
      "SELECT role_id FROM ROLE WHERE role_name = ? LIMIT 1",
      [adminData.roleName]
    );

    let roleId: number;
    if (roleRows.length > 0) {
      roleId = roleRows[0].role_id;
    } else {
      console.log(`Role ${adminData.roleName} not found. Creating it...`);
      const [roleInsert] = await connection.query<any>(
        "INSERT INTO ROLE (role_name, description) VALUES (?, ?)",
        [adminData.roleName, `${adminData.roleName} role`]
      );
      roleId = roleInsert.insertId;
    }

    // 2. Hash the password
    const passwordHash = hashPassword(adminData.password);

    // 3. Insert the user
    const [userInsert] = await connection.query<any>(
      "INSERT INTO USER_ACCOUNT (full_name, username, password_hash, role_id, is_active, company_id) VALUES (?, ?, ?, ?, ?, ?)",
      [adminData.fullName, adminData.username, passwordHash, roleId, true, adminData.companyId]
    );

    console.log("-----------------------------------------");
    console.log("Admin account created successfully!");
    console.log(`Username: ${adminData.username}`);
    console.log(`Password: ${adminData.password}`);
    console.log(`Role:     ${adminData.roleName}`);
    console.log("-----------------------------------------");

  } catch (error) {
    console.error("Error creating admin account:", error);
  } finally {
    connection.release();
    process.exit(0);
  }
}

createAdmin();
