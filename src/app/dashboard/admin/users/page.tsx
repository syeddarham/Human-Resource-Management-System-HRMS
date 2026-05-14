"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

/* ─── Types ──────────────────────────────────────────────────────────────────── */
type User = {
  user_id: number;
  full_name: string;
  username: string;
  phone: string | null;
  is_active: number;
  role_name: string | null;
  last_login_at: string | null;
  created_at: string;
};

type FormState = {
  full_name: string;
  username: string;
  phone: string;
  password: string;
  confirm_password: string;
  is_active: boolean;
};

const EMPTY_FORM: FormState = {
  full_name: "", username: "", phone: "",
  password: "", confirm_password: "", is_active: true,
};

/* ─── Toast ──────────────────────────────────────────────────────────────────── */
function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div className={`fixed bottom-6 right-6 z-[200000] flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl border text-sm font-medium
      ${type === "success" ? "bg-white border-green-200 text-green-700" : "bg-white border-red-200 text-red-600"}`}>
      <span>{type === "success" ? "✓" : "✕"}</span>{msg}
    </div>
  );
}

/* ─── Input ──────────────────────────────────────────────────────────────────── */
function Input({ label, required, type = "text", value, onChange, placeholder, error }: {
  label: string; required?: boolean; type?: string; value: string;
  onChange: (v: string) => void; placeholder?: string; error?: string;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full h-10 rounded-lg border px-3 text-sm bg-white dark:bg-gray-800 dark:text-white pr-${isPassword ? "10" : "3"}
            focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 transition-colors
            ${error ? "border-red-400" : "border-gray-200 dark:border-gray-700"}`}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(p => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            {show
              ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" /></svg>
              : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            }
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

/* ─── Modal ──────────────────────────────────────────────────────────────────── */
function UserModal({ mode, initial, onSave, onClose }: {
  mode: "add" | "edit";
  initial?: User;
  onSave: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormState>(() =>
    initial
      ? { full_name: initial.full_name ?? "", username: initial.username ?? "", phone: initial.phone ?? "", password: "", confirm_password: "", is_active: !!initial.is_active }
      : { ...EMPTY_FORM }
  );
  const [errors, setErrors] = useState<Partial<FormState & { confirm_password: string }>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(p => ({ ...p, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.full_name.trim()) e.full_name = "Name is required.";
    if (!form.username.trim())  e.username  = "Email is required.";
    if (mode === "add" && !form.password)       e.password = "Password is required.";
    if (form.password && form.password !== form.confirm_password) e.confirm_password = "Passwords do not match.";
    if (form.password && form.password.length < 6) e.password = "Minimum 6 characters.";
    setErrors(e as any);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSaving(true);
    const payload: Record<string, any> = {
      full_name: form.full_name,
      username: form.username,
      phone: form.phone,
      is_active: form.is_active,
    };
    if (form.password) payload.password = form.password;

    const url  = mode === "add" ? "/api/admin/users" : `/api/admin/users/${initial!.user_id}`;
    const meth = mode === "add" ? "POST" : "PATCH";
    const res  = await fetch(url, { method: meth, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    setSaving(false);
    if (res.ok) { onSave(); onClose(); }
    else setToast({ msg: data.message, type: "error" });
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            {mode === "add" ? "Add User" : "Edit User"}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-center text-gray-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <Input label="Full Name" required value={form.full_name} onChange={v => set("full_name", v)} placeholder="Syed Arham" error={errors.full_name as string} />
          <Input label="Email (Login)" required value={form.username} onChange={v => set("username", v)} placeholder="example@gmail.com" error={errors.username as string} />
          <Input label="Mobile Number" value={form.phone} onChange={v => set("phone", v)} placeholder="+92 300 0000000" />
          <Input label="Password" required={mode === "add"} type="password" value={form.password} onChange={v => set("password", v)} placeholder={mode === "edit" ? "Leave blank to keep current" : "Min. 6 characters"} error={errors.password as string} />
          <Input label="Confirm Password" required={mode === "add" || !!form.password} type="password" value={form.confirm_password} onChange={v => set("confirm_password", v)} placeholder="Repeat password" error={errors.confirm_password as string} />

          {/* Login Status toggle */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Login Status</label>
            <div className="flex gap-3">
              {[true, false].map(val => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => set("is_active", val)}
                  className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-lg border text-sm font-medium transition-all
                    ${form.is_active === val
                      ? val ? "bg-green-50 border-green-400 text-green-700 dark:bg-green-500/10 dark:border-green-500/40 dark:text-green-400"
                             : "bg-red-50 border-red-400 text-red-600 dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-400"
                      : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300"
                    }`}
                >
                  <div className={`w-2 h-2 rounded-full ${form.is_active === val ? (val ? "bg-green-500" : "bg-red-500") : "bg-gray-300"}`} />
                  {val ? "Enabled" : "Disabled"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800">
          <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            Cancel
          </button>
          <button onClick={submit} disabled={saving}
            className="flex-1 h-10 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
            {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {mode === "add" ? "Create User" : "Save Changes"}
          </button>
        </div>
      </div>
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}

/* ─── Delete Confirm ─────────────────────────────────────────────────────────── */
function DeleteConfirm({ user, onConfirm, onClose }: { user: User; onConfirm: () => void; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </div>
        <div className="text-center">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete User</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Delete <strong>{user.full_name || user.username}</strong>? This cannot be undone.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            onClick={async () => { setLoading(true); await onConfirm(); setLoading(false); }}
            disabled={loading}
            className="flex-1 h-10 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
            {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────────── */
export default function UsersPage() {
  const [users,         setUsers]        = useState<User[]>([]);
  const [loading,       setLoading]      = useState(true);
  const [modal,         setModal]        = useState<"add" | "edit" | null>(null);
  const [editing,       setEditing]      = useState<User | null>(null);
  const [deleting,      setDeleting]     = useState<User | null>(null);
  const [toast,         setToast]        = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [currentUserId, setCurrentUserId]= useState<number | null>(null);

  const [filters, setFilters] = useState({ name: "", email: "", phone: "" });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchUsers = useCallback(async (f = filters) => {
    setLoading(true);
    const qs = new URLSearchParams({ name: f.name, email: f.email, phone: f.phone }).toString();
    const res = await fetch(`/api/admin/users?${qs}`);
    const data = await res.json();
    setUsers(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
    // Fetch current user's ID so we can lock self-deletion
    fetch("/api/admin/me")
      .then(r => r.json())
      .then(d => { if (d.userId) setCurrentUserId(d.userId); })
      .catch(() => {});
  }, []);

  const handleFilterChange = (key: keyof typeof filters, val: string) => {
    const next = { ...filters, [key]: val };
    setFilters(next);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchUsers(next), 350);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res  = await fetch(`/api/admin/users/${deleting.user_id}`, { method: "DELETE" });
    const data = await res.json();
    setDeleting(null);
    if (res.ok) { showToast("User deleted.", "success"); fetchUsers(); }
    else showToast(data.message, "error");
  };

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="User Management" />

      {/* ── Toolbar ── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Search filters */}
          {([
            { key: "name",  placeholder: "Search by name…",  icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
            { key: "email", placeholder: "Search by email…", icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
            { key: "phone", placeholder: "Search by phone…", icon: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" },
          ] as const).map(({ key, placeholder, icon }) => (
            <div key={key} className="relative flex-1 min-w-[180px]">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icon} />
              </svg>
              <input
                value={filters[key]}
                onChange={e => handleFilterChange(key, e.target.value)}
                placeholder={placeholder}
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 transition-colors"
              />
            </div>
          ))}

          {/* Add button */}
          <button
            onClick={() => { setEditing(null); setModal("add"); }}
            className="flex items-center gap-2 h-10 px-5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Add User
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-200 dark:text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            <p className="text-sm font-medium">No users found</p>
            <p className="text-xs mt-1">Add your first user to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["User", "Email", "Phone", "Status", "Last Login", "Actions"].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {users.map(u => (
                  <tr key={u.user_id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
                          {(u.full_name || u.username || "?")[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-white text-[13px] leading-none">{u.full_name || "—"}</p>
                          {u.role_name && <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{u.role_name}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600 dark:text-gray-300 text-[13px]">{u.username}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-gray-400 text-[13px]">{u.phone || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold
                        ${u.is_active ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400" : "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? "bg-green-500" : "bg-red-500"}`} />
                        {u.is_active ? "Enabled" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 dark:text-gray-500 text-[12px]">
                      {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : "Never"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setEditing(u); setModal("edit"); }}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-600 dark:hover:bg-brand-500/10 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        {currentUserId === u.user_id ? (
                          <span className="inline-flex items-center h-8 px-2.5 rounded-lg text-[11px] font-semibold bg-brand-50 text-brand-500 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-500/20">
                            You
                          </span>
                        ) : (
                          <button
                            onClick={() => setDeleting(u)}
                            className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:bg-red-50 hover:border-red-300 hover:text-red-600 dark:hover:bg-red-500/10 transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal && (
        <UserModal
          mode={modal}
          initial={modal === "edit" ? editing! : undefined}
          onSave={() => { fetchUsers(); showToast(modal === "add" ? "User created." : "User updated.", "success"); }}
          onClose={() => { setModal(null); setEditing(null); }}
        />
      )}
      {deleting && <DeleteConfirm user={deleting} onConfirm={handleDelete} onClose={() => setDeleting(null)} />}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}
