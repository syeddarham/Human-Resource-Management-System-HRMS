"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

type Employee = {
  employee_id: number;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department_name: string;
  location_name: string;
  designation_name: string;
  status: string;
  hire_date: string;
  profile_image: string | null;
};

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:      "bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400",
    inactive:    "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-400",
    terminated:  "bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400",
    on_leave:    "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${map[status] ?? map.inactive}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status?.replace("_"," ") ?? "—"}
    </span>
  );
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [deleting,  setDeleting]  = useState<Employee | null>(null);
  const [toast,     setToast]     = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEmployees = useCallback(async (q = search) => {
    setLoading(true);
    const res  = await fetch(`/api/employees?search=${encodeURIComponent(q)}`);
    const data = await res.json();
    setEmployees(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchEmployees(); }, []);

  const handleSearch = (v: string) => {
    setSearch(v);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => fetchEmployees(v), 350);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res  = await fetch(`/api/employees/${deleting.employee_id}`, { method: "DELETE" });
    const data = await res.json();
    setDeleting(null);
    if (res.ok) { showToast("Employee deleted.", "success"); fetchEmployees(); }
    else showToast(data.message, "error");
  };

  const initials = (e: Employee) =>
    `${(e.first_name ?? "?")[0]}${(e.last_name ?? "")[0] ?? ""}`.toUpperCase();

  const colors = ["bg-indigo-500","bg-violet-500","bg-pink-500","bg-sky-500","bg-emerald-500","bg-orange-500"];
  const avatarColor = (id: number) => colors[id % colors.length];

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Employees" />

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search by name, email, employee ID…"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 transition-colors"
          />
        </div>
        <Link href="/dashboard/employees/add">
          <button className="flex items-center gap-2 h-10 px-5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors flex-shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            Add Employee
          </button>
        </Link>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-52">
            <div className="w-7 h-7 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"/>
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-14 h-14 mx-auto mb-3 text-gray-200 dark:text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No employees found</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Add your first employee to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Employee","ID","Department","Location","Designation","Status","Joined",""].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {employees.map(emp => (
                  <tr key={emp.employee_id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {emp.profile_image ? (
                          <img src={emp.profile_image} alt={initials(emp)}
                            className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-gray-100 dark:border-gray-700" />
                        ) : (
                          <div className={`w-9 h-9 rounded-full ${avatarColor(emp.employee_id)} flex items-center justify-center flex-shrink-0 text-white text-xs font-bold`}>
                            {initials(emp)}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-white text-[13px] leading-none">{emp.first_name} {emp.last_name}</p>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{emp.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[12px] font-mono text-gray-500 dark:text-gray-400 whitespace-nowrap">{emp.employee_code || "—"}</td>
                    <td className="px-5 py-3.5 text-[13px] text-gray-600 dark:text-gray-300">{emp.department_name || "—"}</td>
                    <td className="px-5 py-3.5 text-[13px] text-gray-600 dark:text-gray-300">{emp.location_name || "—"}</td>
                    <td className="px-5 py-3.5 text-[13px] text-gray-600 dark:text-gray-300">{emp.designation_name || "—"}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={emp.status}/></td>
                    <td className="px-5 py-3.5 text-[12px] text-gray-400 dark:text-gray-500 whitespace-nowrap">
                      {emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Link href={`/dashboard/employees/${emp.employee_id}`}>
                          <button className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-600 dark:hover:bg-brand-500/10 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                          </button>
                        </Link>
                        <Link href={`/dashboard/employees/${emp.employee_id}/edit`}>
                          <button className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-600 dark:hover:bg-brand-500/10 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                          </button>
                        </Link>
                        <button
                          onClick={() => setDeleting(emp)}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:bg-red-50 hover:border-red-300 hover:text-red-600 dark:hover:bg-red-500/10 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {deleting && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)" }}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Employee</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Delete <strong>{deleting.first_name} {deleting.last_name}</strong>? This cannot be undone.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleting(null)} className="flex-1 h-10 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={handleDelete} className="flex-1 h-10 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-[200000] flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl border text-sm font-medium
          ${toast.type === "success" ? "bg-white border-green-200 text-green-700" : "bg-white border-red-200 text-red-600"}`}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}
    </div>
  );
}
