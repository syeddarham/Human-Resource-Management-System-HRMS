"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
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

export default function EmployeeViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [emp, setEmp] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/employees/${id}`)
      .then(r => r.json())
      .then(d => { setEmp(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!emp || emp.message) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Employee not found.</p>
      <Link href="/dashboard/employees"><button className="px-4 h-9 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Back to Employees</button></Link>
    </div>
  );

  const ec = emp.emergency_contact;

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Employee Profile" />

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
            <Link href={`/dashboard/employees/${id}/edit`}>
              <button className="flex items-center gap-2 h-9 px-4 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                Edit Profile
              </button>
            </Link>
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
        {/* Left column */}
        <div className="space-y-5">
          {/* Personal */}
          <Section title="Personal Information" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>}>
            <div className="space-y-4">
              <Field label="Date of Birth" value={emp.dob ? new Date(emp.dob).toLocaleDateString() : null} />
              <Field label="Gender" value={emp.gender} />
              <Field label="Phone" value={emp.phone} />
              <Field label="Email" value={emp.email} />
            </div>
          </Section>

          {/* Emergency Contact */}
          {ec && (
            <Section title="Emergency Contact" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>}>
              <div className="space-y-4">
                <Field label="Name" value={ec.name} />
                <Field label="Relationship" value={ec.relationship} />
                <Field label="Phone" value={ec.phone} />
              </div>
            </Section>
          )}

          {/* Banking */}
          {emp.bank_name && (
            <Section title="Banking" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>}>
              <div className="space-y-4">
                <Field label="Bank" value={emp.bank_name} />
                <Field label="Account Holder" value={emp.account_holder} />
                <Field label="Account Number" value={emp.account_number ? `••••${emp.account_number.slice(-4)}` : null} />
                <Field label="BIC / SWIFT" value={emp.bank_code} />
                <Field label="Branch" value={emp.bank_branch} />
                <Field label="Tax Payer ID" value={emp.tax_payer_id} />
              </div>
            </Section>
          )}
        </div>

        {/* Middle + Right columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Employment */}
          <Section title="Employment Information" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              <Field label="Department" value={emp.department_name} />
              <Field label="Designation" value={emp.designation_name} />
              <Field label="Location" value={emp.location_name} />
              <Field label="Date of Joining" value={emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : null} />
              <Field label="Status" value={emp.status?.replace("_"," ")} />
            </div>
          </Section>

          {/* Address */}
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

          {/* Experience */}
          {emp.experience?.length > 0 && (
            <Section title="Work Experience" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}>
              <div className="space-y-4">
                {emp.experience.map((e: any, i: number) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-2 flex flex-col items-center flex-shrink-0 mt-1">
                      <div className="w-2 h-2 rounded-full bg-brand-500" />
                      {i < emp.experience.length - 1 && <div className="w-0.5 flex-1 bg-gray-100 dark:bg-gray-800 mt-1" />}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{e.job_title || "—"}</p>
                      <p className="text-xs text-brand-500 font-medium">{e.company}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {e.from_date ? new Date(e.from_date).toLocaleDateString() : "?"} → {e.to_date ? new Date(e.to_date).toLocaleDateString() : "Present"}
                      </p>
                      {e.comment && <p className="text-xs text-gray-500 mt-1">{e.comment}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Education */}
          {emp.education?.length > 0 && (
            <Section title="Education" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 14l9-5-9-5-9 5 9 5z"/><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}/></svg>}>
              <div className="space-y-3">
                {emp.education.map((e: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center flex-shrink-0 text-brand-500 text-xs font-bold">{e.level?.[0] ?? "E"}</div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{e.level}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{e.institute} {e.major ? `· ${e.major}` : ""}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{e.year ?? ""} {e.gpa ? `· GPA ${e.gpa}` : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Skills + Languages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {emp.skills?.length > 0 && (
              <Section title="Skills" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>}>
                <div className="flex flex-wrap gap-2">
                  {emp.skills.map((s: any, i: number) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-100 dark:border-gray-700">
                      {s.skill}
                      {s.years_exp ? <span className="text-gray-400">{s.years_exp}y</span> : null}
                    </span>
                  ))}
                </div>
              </Section>
            )}
            {emp.languages?.length > 0 && (
              <Section title="Languages" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"/></svg>}>
                <div className="space-y-2">
                  {emp.languages.map((l: any, i: number) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{l.language}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">{l.fluency}</span>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>

          {/* Supervisors */}
          {emp.supervisors?.length > 0 && (
            <Section title="Reports To" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>}>
              <div className="space-y-3">
                {emp.supervisors.map((s: any, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full ${colors[i % colors.length]} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                      {(s.supervisor_name ?? "?")[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{s.supervisor_name}</p>
                      <p className="text-xs text-gray-400">{s.reporting_name} {s.reporting_method ? `· ${s.reporting_method}` : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Dependents */}
          {emp.dependents?.length > 0 && (
            <Section title="Dependents" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>}>
              <div className="flex flex-wrap gap-2">
                {emp.dependents.map((d: any, i: number) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{d.name}</span>
                    {d.relationship && <span className="text-xs text-gray-400">({d.relationship})</span>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Documents */}
          {emp.documents?.length > 0 && (
            <Section title="Documents" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>}>
              <div className="space-y-2">
                {emp.documents.map((d: any, i: number) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
                        <svg className="w-4 h-4 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{d.doc_type}</p>
                        <p className="text-xs text-gray-400">{d.file_path?.split("/").pop()}</p>
                      </div>
                    </div>
                    {d.file_path && (
                      <a href={d.file_path} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-brand-500 hover:underline font-medium flex-shrink-0">View</a>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>

      {/* Back link */}
      <div className="flex justify-start">
        <Link href="/dashboard/employees">
          <button className="flex items-center gap-2 h-9 px-4 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
            Back to Employees
          </button>
        </Link>
      </div>
    </div>
  );
}
