import { cookies } from "next/headers";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Badge from "@/components/ui/badge/Badge";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  const session = token ? verifyAuthToken(token) : null;

  const modules = [
    { name: "Employees", desc: "Employee profiles and org structure", href: "/dashboard/employees" },
    { name: "Attendance", desc: "Daily attendance tracking", href: "/dashboard/attendance" },
    { name: "Leave", desc: "Leave requests and approvals", href: "/dashboard/leave" },
    { name: "Holidays", desc: "Holiday calendar", href: "/dashboard/holidays" },
    { name: "Payroll", desc: "Payroll periods and payslips", href: "/dashboard/payslip/payroll" },
    { name: "Set Salary", desc: "Salary setup and components", href: "/dashboard/payslip/set-salary" },
    { name: "Awards", desc: "Employee awards", href: "/dashboard/awards" },
    { name: "Promotion", desc: "Promotion records", href: "/dashboard/promotions" },
    { name: "Resignation", desc: "Resignation tracking", href: "/dashboard/resignations" },
    { name: "Termination", desc: "Termination records", href: "/dashboard/terminations" },
    { name: "Warnings", desc: "Warning notices", href: "/dashboard/warnings" },
    { name: "Complaint", desc: "Complaint handling", href: "/dashboard/complaints" },
    { name: "Events", desc: "Company events", href: "/dashboard/events" },
    { name: "Announcements", desc: "Company announcements", href: "/dashboard/announcements" },
  ];

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Dashboard" />

      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-500 to-brand-700 p-6 text-white shadow-md">
        <p className="text-sm font-medium text-white/70 mb-1">Welcome back</p>
        <h1 className="text-2xl font-bold">
          {session?.username ?? "User"}
        </h1>
        <p className="text-sm text-white/70 mt-1">
          Here&apos;s what&apos;s happening in your company today.
        </p>
      </div>
      {/* Module Overview */}
      <ComponentCard
        title="HRMS Modules"
        desc="All available modules for your company. Build your HR workflow step by step."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-4">
          {modules.map((mod) => (
            <a
              key={mod.name}
              href={mod.href}
              className="group flex flex-col gap-2 rounded-xl border border-gray-100 dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.02] p-4 hover:border-brand-200 dark:hover:border-brand-500/30 hover:bg-brand-50 dark:hover:bg-brand-500/5 transition-all duration-200"
            >
              <div className="flex items-start justify-between">
                <span className="font-semibold text-gray-800 dark:text-white text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {mod.name}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{mod.desc}</p>
            </a>
          ))}
        </div>
      </ComponentCard>
    </div>
  );
}
