"use client";
import { useEffect, useRef, useState } from "react";
import { Field, Input, Select } from "./FormPrimitives";

type Emp = Record<string, any>;
type DropdownData = { locations: any[]; employment_types: any[]; shift_types: any[]; users: any[] };

/* ── Avatar Picker ───────────────────────────────────────────── */
function AvatarPicker({
  current, employeeId, initials, color, onChange,
}: {
  current?: string | null;
  employeeId?: string;
  initials: string;
  color: string;
  onChange?: (url: string | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Sync if current changes (edit load)
  useEffect(() => { setPreview(current ?? null); }, [current]);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);

    // If we have an employee ID, upload to server right away
    if (employeeId) {
      setUploading(true);
      const fd = new FormData();
      fd.append("avatar", file);
      const res  = await fetch(`/api/employees/${employeeId}/avatar`, { method: "POST", body: fd });
      const data = await res.json();
      setUploading(false);
      if (res.ok) onChange?.(data.profile_image);
    } else {
      // On add mode, store file reference in the form via a hidden temp url
      onChange?.(URL.createObjectURL(file));
    }
  };

  const remove = async () => {
    setPreview(null);
    onChange?.(null);
    if (employeeId) {
      await fetch(`/api/employees/${employeeId}/avatar`, { method: "DELETE" });
    }
  };

  return (
    <div className="flex items-center gap-5">
      {/* Avatar display */}
      <div className="relative flex-shrink-0">
        {preview ? (
          <img src={preview} alt="Profile" className="w-20 h-20 rounded-2xl object-cover border-2 border-white dark:border-gray-800 shadow-md" />
        ) : (
          <div className={`w-20 h-20 rounded-2xl ${color} flex items-center justify-center text-white text-2xl font-bold shadow-md`}>
            {initials}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {preview && (
          <button type="button" onClick={remove}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md hover:bg-red-600 transition-colors">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        )}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        onClick={() => fileRef.current?.click()}
        className={`flex-1 border-2 border-dashed rounded-xl px-4 py-4 cursor-pointer transition-colors text-center
          ${drag ? "border-brand-400 bg-brand-50 dark:bg-brand-500/10" : "border-gray-200 dark:border-gray-700 hover:border-brand-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"}`}>
        <svg className="w-6 h-6 mx-auto mb-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">Click or drag photo here</p>
        <p className="text-[11px] text-gray-400 mt-0.5">JPEG, PNG, WebP · Max 5 MB</p>
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
    </div>
  );
}

/* ── User search (only unlinked users) ──────────────────────── */
function UserSearch({ value, onChange }: { value: string; onChange: (id: string, name: string) => void }) {
  const [users, setUsers] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen]   = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`/api/admin/users?unlinkedOnly=true&name=${encodeURIComponent(query)}`)
        .then(r => r.json()).then(d => setUsers(Array.isArray(d) ? d : []));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <div className="relative">
      <input
        value={query || value}
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search user…"
        className="w-full h-10 px-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 transition-colors"
      />
      {open && users.length > 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
          {users.map(u => (
            <button key={u.user_id} type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
              onClick={() => { onChange(String(u.user_id), u.full_name || u.username); setQuery(u.full_name || u.username); setOpen(false); }}>
              <span className="font-medium">{u.full_name || u.username}</span>
              <span className="text-gray-400 ml-2 text-xs">{u.username}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Main tab ───────────────────────────────────────────────── */
export default function TabPersonal({ data, onChange, dd, employeeId }: { data: Emp; onChange: (k: string, v: any) => void; dd: DropdownData; employeeId?: string }) {
  /* Cascading state */
  const [departments,  setDepartments]  = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);

  /* When location changes → fetch filtered departments, reset dept + designation */
  useEffect(() => {
    setDepartments([]);
    setDesignations([]);
    if (!data.location_id) return;
    fetch(`/api/admin/departments?location_id=${data.location_id}`)
      .then(r => r.json())
      .then(d => setDepartments(Array.isArray(d) ? d : []));
  }, [data.location_id]);

  /* When department changes → fetch filtered designations, reset designation */
  useEffect(() => {
    setDesignations([]);
    if (!data.department_id) return;
    fetch(`/api/admin/designations?department_id=${data.department_id}`)
      .then(r => r.json())
      .then(d => setDesignations(Array.isArray(d) ? d : []));
  }, [data.department_id]);

  const handleLocationChange = (v: string) => {
    onChange("location_id", v);
    onChange("department_id", "");
    onChange("designation_id", "");
  };

  const handleDepartmentChange = (v: string) => {
    onChange("department_id", v);
    onChange("designation_id", "");
  };

  return (
    <div className="space-y-6">
      {/* Personal Information */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Personal Information</h4>

        {/* Profile Photo */}
        <div className="mb-5 p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Profile Photo</p>
          <AvatarPicker
            current={data.profile_image}
            employeeId={employeeId}
            initials={`${(data.first_name ?? "?")[0]}${(data.last_name ?? "")[0] ?? ""}`.toUpperCase() || "?"}
            color="bg-brand-500"
            onChange={url => onChange("profile_image", url)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Employee ID">
            <Input value={data.employee_code || "Auto-generated"} onChange={() => {}} disabled />
          </Field>
          <Field label="Select User">
            <UserSearch
              value={data._user_display || ""}
              onChange={(id, name) => { onChange("user_id", id); onChange("_user_display", name); }}
            />
          </Field>
          <Field label="First Name" required>
            <Input value={data.first_name || ""} onChange={v => onChange("first_name", v)} placeholder="John" />
          </Field>
          <Field label="Last Name" required>
            <Input value={data.last_name || ""} onChange={v => onChange("last_name", v)} placeholder="Doe" />
          </Field>
          <Field label="Date of Birth" required>
            <Input type="date" value={data.dob || ""} onChange={v => onChange("dob", v)} />
          </Field>
          <Field label="Gender" required>
            <Select value={data.gender || ""} onChange={v => onChange("gender", v)}
              options={[{ value: "Male", label: "Male" }, { value: "Female", label: "Female" }, { value: "Other", label: "Other" }]} />
          </Field>
          <Field label="Email">
            <Input type="email" value={data.email || ""} onChange={v => onChange("email", v)} placeholder="john@company.com" />
          </Field>
          <Field label="Phone">
            <Input value={data.phone || ""} onChange={v => onChange("phone", v)} placeholder="+92 300 0000000" />
          </Field>
        </div>
      </div>

      {/* Employment Information */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Employment Information</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date of Joining" required>
            <Input type="date" value={data.hire_date || ""} onChange={v => onChange("hire_date", v)} />
          </Field>
          <Field label="Status">
            <Select value={data.status || "active"} onChange={v => onChange("status", v)}
              options={[
                { value: "active",     label: "Active" },
                { value: "inactive",   label: "Inactive" },
                { value: "on_leave",   label: "On Leave" },
                { value: "terminated", label: "Terminated" },
              ]} />
          </Field>

          {/* Location → Department → Designation (cascading) */}
          <Field label="Location" required>
            <Select
              value={data.location_id || ""}
              onChange={handleLocationChange}
              options={(Array.isArray(dd.locations) ? dd.locations : []).map(l => ({ value: String(l.location_id), label: l.name }))}
            />
          </Field>

          <Field label="Department" required>
            {!data.location_id ? (
              <div className="h-10 px-3 flex items-center rounded-lg border border-dashed border-gray-200 dark:border-gray-700 text-sm text-gray-400">
                Select a location first
              </div>
            ) : (
              <Select
                value={data.department_id || ""}
                onChange={handleDepartmentChange}
                options={departments.map(d => ({ value: String(d.department_id), label: d.dept_name }))}
                placeholder={departments.length === 0 ? "No departments for this location" : "-- Select --"}
              />
            )}
          </Field>

          <Field label="Designation" required>
            {!data.department_id ? (
              <div className="h-10 px-3 flex items-center rounded-lg border border-dashed border-gray-200 dark:border-gray-700 text-sm text-gray-400">
                Select a department first
              </div>
            ) : (
              <Select
                value={data.designation_id || ""}
                onChange={v => onChange("designation_id", v)}
                options={designations.map(d => ({ value: String(d.designation_id), label: d.designation_name }))}
                placeholder={designations.length === 0 ? "No designations for this department" : "-- Select --"}
              />
            )}
          </Field>

          <Field label="Employment Type" required>
            <Select value={data.employment_type_id || ""} onChange={v => onChange("employment_type_id", v)}
              options={(Array.isArray(dd.employment_types) ? dd.employment_types : []).map(e => ({ value: String(e.type_id), label: e.name }))} />
          </Field>

          <Field label="Shift" required>
            <Select value={data.shift_type_id || ""} onChange={v => onChange("shift_type_id", v)}
              options={(Array.isArray(dd.shift_types) ? dd.shift_types : []).map(s => ({ value: String(s.type_id), label: s.name }))} />
          </Field>
        </div>
      </div>
    </div>
  );
}
