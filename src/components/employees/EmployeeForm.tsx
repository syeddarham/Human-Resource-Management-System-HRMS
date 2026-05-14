"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TabPersonal from "./TabPersonal";
import TabContact from "./TabContact";
import TabQualifications from "./TabQualifications";
import TabReporting from "./TabReporting";
import { TabBanking, TabHoursRate } from "./TabBankingHours";
import TabDocuments from "./TabDocuments";

type DropdownData = { locations: any[]; employment_types: any[]; shift_types: any[]; users: any[] };

const TABS = [
  { id: "personal",       label: "Personal Info" },
  { id: "contact",        label: "Contact Details" },
  { id: "qualifications", label: "Qualifications" },
  { id: "reporting",      label: "Dependents & Reporting" },
  { id: "banking",        label: "Banking" },
  { id: "hours",          label: "Hours & Rate" },
  { id: "documents",      label: "Documents" },
];

const EMPTY_QUAL = { experience: [], education: [], skills: [], languages: [] };
const EMPTY_REL  = { dependents: [], supervisors: [], subordinates: [] };

export default function EmployeeForm({ mode, employeeId }: { mode: "add" | "edit"; employeeId?: string }) {
  const router = useRouter();
  const [tab,    setTab]    = useState("personal");
  const [data,   setData]   = useState<Record<string, any>>({ status: "active" });
  const [qual,   setQual]   = useState(EMPTY_QUAL);
  const [rel,    setRel]    = useState(EMPTY_REL);
  const [docs,   setDocs]   = useState<any[]>([]);
  const [dd,     setDd]     = useState<DropdownData>({ locations: [], employment_types: [], shift_types: [], users: [] });
  const [saving, setSaving] = useState(false);
  const [toast,  setToast]  = useState<{ msg: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    // Load static dropdowns — departments/designations are loaded reactively in TabPersonal
    Promise.all([
      fetch("/api/admin/locations").then(r=>r.json()).catch(()=>[]),
      fetch("/api/admin/types?category=employment").then(r=>r.json()).catch(()=>[]),
      fetch("/api/admin/types?category=shift").then(r=>r.json()).catch(()=>[]),
    ]).then(([locations, employment_types, shift_types]) => {
      setDd({
        locations:        Array.isArray(locations)        ? locations        : [],
        employment_types: Array.isArray(employment_types) ? employment_types : [],
        shift_types:      Array.isArray(shift_types)      ? shift_types      : [],
        users: [],
      });
    });

    if (mode === "add") {
      fetch("/api/employees/next-code")
        .then(r => r.json())
        .then(d => {
          if (d.nextCode) setData(p => ({ ...p, employee_code: d.nextCode }));
        })
        .catch(() => {});
    }

    if (mode === "edit" && employeeId) {
      fetch(`/api/employees/${employeeId}`).then(r=>r.json()).then(d => {
        const { experience, education, skills, languages, dependents, supervisors, subordinates, documents, emergency_contact, ...core } = d;
        setData({ ...core, emergency_name: emergency_contact?.name, emergency_relationship: emergency_contact?.relationship, emergency_phone: emergency_contact?.phone });
        setQual({ experience: experience ?? [], education: education ?? [], skills: skills ?? [], languages: languages ?? [] });
        setRel({ dependents: dependents ?? [], supervisors: supervisors ?? [], subordinates: subordinates ?? [] });
        setDocs(documents ?? []);
      });
    }
  }, [mode, employeeId]);

  const set = (k: string, v: any) => setData(p => ({ ...p, [k]: v }));

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async () => {
    if (!data.first_name || !data.last_name) return showToast("First and last name are required.", "error");
    setSaving(true);

    const payload = { ...data };
    const url  = mode === "add" ? "/api/employees" : `/api/employees/${employeeId}`;
    const meth = mode === "add" ? "POST" : "PATCH";
    const res  = await fetch(url, { method: meth, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const body = await res.json();

    if (!res.ok) { setSaving(false); return showToast(body.message || "Failed to save.", "error"); }

    const empId = mode === "add" ? body.employee_id : employeeId;

    // Save qualifications
    for (const [type, items] of Object.entries(qual)) {
      for (const item of items as any[]) {
        if (!item.id) {
          const { _file, _preview, ...clean } = item;
          await fetch(`/api/employees/${empId}/qualifications?type=${type === "skills" ? "skill" : type === "languages" ? "language" : type.replace(/s$/, "")}`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(clean),
          });
        }
      }
    }
    // Save dependents/supervisors/subordinates
    for (const [type, items] of Object.entries(rel)) {
      for (const item of items as any[]) {
        if (!item.id) {
          const t = type === "supervisors" ? "supervisor" : type === "subordinates" ? "subordinate" : "dependent";
          const payload: any = { relationship: item.relationship, reporting_name: item.reporting_name, reporting_method: item.reporting_method };
          if (t === "supervisor")   payload.supervisor_employee_id   = item._ref_id;
          if (t === "subordinate")  payload.subordinate_employee_id  = item._ref_id;
          if (t === "dependent")    { payload.name = item._name; }
          await fetch(`/api/employees/${empId}/qualifications?type=${t}`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
          });
        }
      }
    }

    setSaving(false);
    showToast(mode === "add" ? "Employee created successfully!" : "Employee updated.", "success");
    setTimeout(() => router.push("/dashboard/employees"), 1200);
  };

  return (
    <div className="space-y-4">
      {/* Tab bar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 px-2 py-2">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap
                ${tab === t.id ? "bg-brand-500 text-white shadow-sm" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        {tab === "personal"       && <TabPersonal data={data} onChange={set} dd={dd} employeeId={employeeId} />}
        {tab === "contact"        && <TabContact data={data} onChange={set} />}
        {tab === "qualifications" && <TabQualifications qual={qual} onChange={(s, v) => setQual(p => ({ ...p, [s]: v }))} />}
        {tab === "reporting"      && <TabReporting rel={rel} onChange={(k, v) => setRel(p => ({ ...p, [k]: v }))} />}
        {tab === "banking"        && <TabBanking data={data} onChange={set} />}
        {tab === "hours"          && <TabHoursRate data={data} onChange={set} />}
        {tab === "documents"      && <TabDocuments docs={docs} onChange={setDocs} employeeId={employeeId} />}
      </div>

      {/* Save bar */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 px-6 py-4">
        <button type="button" onClick={() => router.back()}
          className="h-10 px-5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
          Cancel
        </button>
        <button type="button" onClick={handleSave} disabled={saving}
          className="h-10 px-8 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-60">
          {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>}
          {mode === "add" ? "Create Employee" : "Save Changes"}
        </button>
      </div>

      {toast && (
        <div className={`fixed bottom-6 right-6 z-[200000] flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl border text-sm font-medium
          ${toast.type === "success" ? "bg-white border-green-200 text-green-700" : "bg-white border-red-200 text-red-600"}`}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}
    </div>
  );
}
