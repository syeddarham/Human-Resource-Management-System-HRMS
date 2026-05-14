"use client";
import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import TextArea from "@/components/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";

// ─── Config per category ─────────────────────────────────────────────────────
type CategoryConfig = {
  key: string;
  label: string;
  hasDescription: boolean;
  hasIsRequired: boolean;
};

const CATEGORIES: CategoryConfig[] = [
  { key: "document",    label: "Document Types",    hasDescription: true,  hasIsRequired: true  },
  { key: "award",       label: "Award Types",       hasDescription: true,  hasIsRequired: false },
  { key: "termination", label: "Termination Types", hasDescription: false, hasIsRequired: false },
  { key: "warning",     label: "Warning Types",     hasDescription: false, hasIsRequired: false },
  { key: "employment",  label: "Employment Types",  hasDescription: false, hasIsRequired: false },
  { key: "shift",       label: "Shift Types",       hasDescription: true,  hasIsRequired: false },
  { key: "complaint",   label: "Complaint Types",   hasDescription: false, hasIsRequired: false },
  { key: "holiday",     label: "Holiday Types",     hasDescription: false, hasIsRequired: false },
  { key: "event",       label: "Event Types",       hasDescription: false, hasIsRequired: false },
  { key: "allowance",   label: "Allowance Types",   hasDescription: true,  hasIsRequired: false },
  { key: "deduction",   label: "Deduction Types",   hasDescription: true,  hasIsRequired: false },
  { key: "loan",        label: "Loan Types",        hasDescription: true,  hasIsRequired: false },
  { key: "leave",       label: "Leave Types",       hasDescription: true,  hasIsRequired: false },
  { key: "promotion",   label: "Promotion Types",   hasDescription: true,  hasIsRequired: false },
  { key: "resignation", label: "Resignation Types", hasDescription: true,  hasIsRequired: false },
  { key: "announcement",label: "Announcement Types",hasDescription: true,  hasIsRequired: false },
];

type TypeRecord = {
  type_id: number;
  name: string;
  description: string | null;
  is_required: number;
};

type ModalData = { type_id?: number; name: string; description: string; is_required: boolean };
const EMPTY_MODAL: ModalData = { name: "", description: "", is_required: false };

// ─── Single-category manager ──────────────────────────────────────────────────
function TypeManager({ config }: { config: CategoryConfig }) {
  const [items, setItems] = useState<TypeRecord[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: ModalData }>({
    open: false, mode: "add", data: { ...EMPTY_MODAL },
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await fetch(`/api/admin/types?category=${config.key}&search=${encodeURIComponent(search)}`);
      if (res.ok) {
        setItems(await res.json());
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to load types" }));
        const errorMsg = `${res.status} ${res.statusText}: ${errorData.message || "Failed to load types"}`;
        console.error("Type load error:", errorMsg, errorData);
        setLoadError(errorMsg);
        setItems([]);
      }
    } catch (err) {
      console.error("Type load network error:", err);
      setLoadError("Network error. Please try again.");
      setItems([]);
    }
  }, [config.key, search]);

  useEffect(() => { load(); }, [load]);

  const openAdd  = () => { setError(null); setModal({ open: true, mode: "add",  data: { ...EMPTY_MODAL } }); };
  const openEdit = (r: TypeRecord) => { setError(null); setModal({ open: true, mode: "edit", data: { type_id: r.type_id, name: r.name, description: r.description ?? "", is_required: !!r.is_required } }); };
  const close    = () => { setError(null); setModal((p) => ({ ...p, open: false })); };
  const setField = (key: keyof ModalData, value: any) => { setError(null); setModal((p) => ({ ...p, data: { ...p.data, [key]: value } })); };

  const save = async () => {
    if (!modal.data.name.trim()) {
      setError("Name is required");
      return;
    }
    setSaving(true);
    setError(null);
    const isEdit = modal.mode === "edit";
    const url = isEdit ? `/api/admin/types/${modal.data.type_id}` : "/api/admin/types";

    try {
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: config.key, ...modal.data }),
      });

      if (res.ok) {
        setSaving(false);
        close();
        load();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to save type" }));
        setError(errorData.message || `HTTP ${res.status}: Failed to save type`);
        setSaving(false);
      }
    } catch (err) {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/types/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDeleteId(null);
        load();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to delete type" }));
        alert(errorData.message || `HTTP ${res.status}: Failed to delete type`);
      }
    } catch (err) {
      alert("Network error. Please try again.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Load Error Alert */}
      {loadError && (
        <div className="px-4 py-3 rounded-lg bg-error-50 dark:bg-error-500/10 border border-error-200 dark:border-error-500/20 text-error-600 dark:text-error-400 text-sm font-medium">
           {loadError}
        </div>
      )}

      {/* Search + Add */}
      <div className="flex items-center gap-3">
        <div className="flex-1 max-w-xs">
          <Input
            placeholder={`Search ${config.label.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button size="sm" onClick={openAdd}>+ Add</Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Name</TableCell>
              {config.hasDescription && <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Description</TableCell>}
              {config.hasIsRequired && <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Required</TableCell>}
              <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">Actions</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {items.length === 0 ? (
              <TableRow>
                <TableCell className="px-4 py-8 text-center text-gray-400 text-sm" colSpan={2 + (config.hasDescription ? 1 : 0) + (config.hasIsRequired ? 1 : 0)}>
                  No {config.label.toLowerCase()} yet. Click &ldquo;Add&rdquo; to create one.
                </TableCell>
              </TableRow>
            ) : items.map((item) => (
              <TableRow key={item.type_id}>
                <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">{item.name}</TableCell>
                {config.hasDescription && <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm">{item.description || "—"}</TableCell>}
                {config.hasIsRequired && (
                  <TableCell className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${item.is_required ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                      {item.is_required ? "Yes" : "No"}
                    </span>
                  </TableCell>
                )}
                <TableCell className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(item)} className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors">Edit</button>
                    <button onClick={() => setDeleteId(item.type_id)} className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors">Delete</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {modal.mode === "add" ? `Add ${config.label.replace(" Types", " Type").replace(" Type Type", " Type")}` : "Edit"}
              </h3>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">X</button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              {error && (
                <div className="px-3 py-2 rounded-lg bg-error-50 dark:bg-error-500/10 border border-error-200 dark:border-error-500/20 text-error-600 dark:text-error-400 text-sm font-medium">
                  {error}
                </div>
              )}
              <div>
                <Label>Name <span className="text-error-500">*</span></Label>
                <Input value={modal.data.name} onChange={(e) => setField("name", e.target.value)} placeholder="Enter name" />
              </div>
              {config.hasDescription && (
                <div>
                  <Label>Description</Label>
                  <TextArea value={modal.data.description} onChange={(v) => setField("description", v)} rows={3} placeholder="Optional description..." />
                </div>
              )}
              {config.hasIsRequired && (
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_required"
                    checked={modal.data.is_required}
                    onChange={(e) => setField("is_required", e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                  />
                  <label htmlFor="is_required" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                    Is Required
                  </label>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
              <Button variant="outline" size="sm" onClick={close}>Cancel</Button>
              <Button size="sm" onClick={save} disabled={saving || !modal.data.name.trim()}>{saving ? "Saving..." : "Save"}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center">
            <div className="text-lg font-semibold mb-3">Delete</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete this entry?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button size="sm" onClick={() => remove(deleteId)}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TypesPage() {
  const [activeTab, setActiveTab] = useState(CATEGORIES[0].key);
  const activeConfig = CATEGORIES.find((c) => c.key === activeTab)!;

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Type Management" />

      {/* Tab Bar */}
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto no-scrollbar">
        <nav className="flex gap-1 pb-0 min-w-max">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveTab(cat.key)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-all duration-150 border-b-2 -mb-px
                ${activeTab === cat.key
                  ? "border-brand-500 text-brand-600 dark:text-brand-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
            >
              {cat.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Active Manager */}
      <ComponentCard title={activeConfig.label}>
        <TypeManager key={activeTab} config={activeConfig} />
      </ComponentCard>
    </div>
  );
}
