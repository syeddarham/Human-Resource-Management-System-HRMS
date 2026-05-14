import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import pool from "@/lib/db";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import CompanySettingsForm from "@/components/admin/CompanySettingsForm";

export default async function CompanySettingsPage() {
  // 1. Verify session
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) redirect("/");

  const session = verifyAuthToken(token);
  if (!session) redirect("/");

  // 2. Resolve companyId — use session.companyId if available,
  //    otherwise look it up via the user's user_account row (backward-compat)
  let companyId: number | null = session.companyId ?? null;

  const connection = await pool.getConnection();
  try {
    if (!companyId && session.userId) {
      const [rows] = await connection.query<any[]>(
        "SELECT company_id FROM user_account WHERE user_id = ? LIMIT 1",
        [session.userId]
      );
      companyId = rows[0]?.company_id ?? null;
    }

    if (!companyId) redirect("/dashboard");
    const [rows] = await connection.query<any[]>(
      "SELECT * FROM company WHERE company_id = ? LIMIT 1",
      [companyId]
    );
    const company = rows[0] ?? {};
    const initial = {
      company_name:        String(company.company_name        ?? ""),
      email:               String(company.email               ?? ""),
      telephone:           String(company.telephone           ?? ""),
      registration_number: String(company.registration_number ?? ""),
      address:             String(company.address             ?? ""),
      city:                String(company.city                ?? ""),
      state:               String(company.state               ?? ""),
      country:             String(company.country             ?? ""),
      zip_code:            String(company.zip_code            ?? ""),
      notes:               String(company.notes               ?? ""),
      tax_type:            (company.tax_type && company.tax_type !== "") ? String(company.tax_type) : "vat",
      tax_number:          String(company.tax_number          ?? ""),
      logo_url:            String(company.logo_url            ?? ""),
      employee_id_prefix:  String(company.employee_id_prefix  ?? "EMP"),
    };

    return (
      <div className="space-y-6">
        <CompanySettingsForm initial={initial} />
      </div>
    );
  } finally {
    connection.release();
  }
}
