"use client";
import { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

type Employee = Record<string, any>;

const colors = ["bg-indigo-500","bg-violet-500","bg-pink-500","bg-sky-500","bg-emerald-500","bg-orange-500"];
const avatarColor = (id: number) => colors[id % colors.length];

function initials(e: Employee) {
  return `${(e.first_name ?? "?")[0]}${(e.last_name ?? "")[0] ?? ""}`.toUpperCase();
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-gray-800">
        <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center text-brand-500 flex-shrink-0">
          {icon}
        </div>
        <h3 className="text-sm font-bold text-gray-800 dark:text-white">{title}</h3>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">{label}</p>
      <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">{value || <span className="text-gray-300 dark:text-gray-600 font-normal">—</span>}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:     "bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400",
    inactive:   "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-400",
    terminated: "bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400",
    on_leave:   "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${map[status] ?? map.inactive}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status?.replace("_", " ") ?? "—"}
    </span>
  );
}

function Tag({ label }: { label: string }) {
  return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-500/20">{label}</span>;
}

export default function ProfilePage() {
  const [emp, setEmp] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const meRes = await fetch("/api/admin/me");
        if (!meRes.ok) throw new Error("Not logged in");
        const me = await meRes.json();
        
        if (!me.employeeId) {
          setLoading(false);
          return;
        }

        const res = await fetch(`/api/employees/${me.employeeId}`);
        const data = await res.json();
        setEmp(data);
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!emp || emp.message) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Profile not found. Are you an employee?</p>
    </div>
  );

  const ec = emp.emergency_contact;

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="My Profile" />

      {/* Header card */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {/* Banner */}
        <div className="h-28 bg-gradient-to-r from-brand-500 to-brand-600 relative">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
        </div>
        {/* Profile info */}
        <div className="px-6 pb-6 relative">
          <div className="absolute -top-10 flex-shrink-0">
            {emp.profile_image ? (
              <img src={emp.profile_image} alt={`${emp.first_name} ${emp.last_name}`}
                className="w-20 h-20 rounded-2xl object-cover border-4 border-white dark:border-gray-900 shadow-lg" />
            ) : (
              <div className={`w-20 h-20 rounded-2xl ${avatarColor(emp.employee_id)} flex items-center justify-center text-white text-2xl font-bold shadow-lg border-4 border-white dark:border-gray-900`}>
                {initials(emp)}
              </div>
            )}
          </div>
          <div className="pt-12 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{emp.first_name} {emp.last_name}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{emp.email || "—"}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                {emp.status && <StatusBadge status={emp.status} />}
                {emp.employee_code && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                    🪪 {emp.employee_code}
                  </span>
                )}
                {emp.department_name && <Tag label={emp.department_name} />}
                {emp.designation_name && <Tag label={emp.designation_name} />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Date Joined", value: emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : "—" },
          { label: "Location", value: emp.location_name || "—" },
          { label: "Basic Salary", value: emp.basic_salary ? `PKR ${Number(emp.basic_salary).toLocaleString()}` : "—" },
          { label: "Hours / Day", value: emp.hours_per_day ? `${emp.hours_per_day} hrs` : "—" },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1">{s.label}</p>
            <p className="text-base font-bold text-gray-800 dark:text-white">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <Section title="Personal Information" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>}>
            <div className="space-y-4">
              <Field label="Date of Birth" value={emp.dob ? new Date(emp.dob).toLocaleDateString() : null} />
              <Field label="Gender" value={emp.gender} />
              <Field label="Phone" value={emp.phone} />
              <Field label="Email" value={emp.email} />
            </div>
          </Section>

          {ec && (
            <Section title="Emergency Contact" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>}>
              <div className="space-y-4">
                <Field label="Name" value={ec.name} />
                <Field label="Relationship" value={ec.relationship} />
                <Field label="Phone" value={ec.phone} />
              </div>
            </Section>
          )}
        </div>

        <div className="lg:col-span-2 space-y-5">
          <Section title="Employment Information" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              <Field label="Department" value={emp.department_name} />
              <Field label="Designation" value={emp.designation_name} />
              <Field label="Location" value={emp.location_name} />
              <Field label="Date of Joining" value={emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : null} />
              <Field label="Status" value={emp.status?.replace("_"," ")} />
            </div>
          </Section>

          {emp.city && (
            <Section title="Address" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>}>
              <div className="grid grid-cols-2 gap-5">
                <Field label="Address Line 1" value={emp.address_line1} />
                <Field label="Address Line 2" value={emp.address_line2} />
                <Field label="City" value={emp.city} />
                <Field label="State" value={emp.state} />
                <Field label="Country" value={emp.country} />
                <Field label="Postal Code" value={emp.postal_code} />
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
