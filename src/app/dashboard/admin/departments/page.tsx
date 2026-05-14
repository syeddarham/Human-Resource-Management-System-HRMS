"use client";
import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import {
  Table, TableBody, TableCell, TableHeader, TableRow,
} from "@/components/ui/table";

type Location = { location_id: number; name: string };
type Department = { department_id: number; dept_name: string; location_name: string | null; location_id: number | null };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: { department_id?: number; dept_name: string; location_id: string } }>({
    open: false, mode: "add", data: { dept_name: "", location_id: "" },
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchDepts = useCallback(async () => {
    const res = await fetch(`/api/admin/departments?search=${encodeURIComponent(search)}`);
    if (res.ok) setDepartments(await res.json());
  }, [search]);

  useEffect(() => { fetchDepts(); }, [fetchDepts]);

  useEffect(() => {
    fetch("/api/admin/locations").then((r) => r.json()).then(setLocations);
  }, []);

  const locationOptions = [
    { value: "", label: "No Location" },
    ...locations.map((l) => ({ value: String(l.location_id), label: l.name })),
  ];

  const openAdd = () => setModal({ open: true, mode: "add", data: { dept_name: "", location_id: "" } });
  const openEdit = (d: Department) => setModal({ open: true, mode: "edit", data: { department_id: d.department_id, dept_name: d.dept_name, location_id: d.location_id ? String(d.location_id) : "" } });
  const closeModal = () => setModal((p) => ({ ...p, open: false }));

  const handleSave = async () => {
    setSaving(true);
    const isEdit = modal.mode === "edit";
    const url = isEdit ? `/api/admin/departments/${modal.data.department_id}` : "/api/admin/departments";
    await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dept_name: modal.data.dept_name,
        location_id: modal.data.location_id || null,
      }),
    });
    setSaving(false);
    closeModal();
    fetchDepts();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/departments/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchDepts();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageBreadcrumb pageTitle="Departments" />
        <Button size="sm" onClick={openAdd}>+ Add Department</Button>
      </div>

      {/* Search */}
      <ComponentCard title="Search">
        <div className="max-w-sm">
          <Label>Department Name</Label>
          <Input placeholder="Search departments..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </ComponentCard>

      {/* Table */}
      <ComponentCard title={`Departments (${departments.length})`}>
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  {["Department Name", "Location", "Actions"].map((h) => (
                    <TableCell key={h} isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">{h}</TableCell>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {departments.length === 0 ? (
                  <TableRow>
                    <TableCell className="px-4 py-8 text-center text-gray-400" colSpan={3}>
                      No departments yet. Click &ldquo;Add Department&rdquo; to get started.
                    </TableCell>
                  </TableRow>
                ) : departments.map((dept) => (
                  <TableRow key={dept.department_id}>
                    <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">{dept.dept_name}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{dept.location_name || "—"}</TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(dept)} className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors">Edit</button>
                        <button onClick={() => setDeleteId(dept.department_id)} className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors">Delete</button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </ComponentCard>

      {/* Add/Edit Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeModal} />

          {/* Modal Content */}
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {modal.mode === "add" ? "Add Department" : "Edit Department"}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">X</button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              <div>
                <Label>Department Name <span className="text-error-500">*</span></Label>
                <Input
                  value={modal.data.dept_name}
                  onChange={(e) => setModal((p) => ({ ...p, data: { ...p.data, dept_name: e.target.value } }))}
                  placeholder="e.g. Engineering"
                />
              </div>
              <div>
                <Label>Location</Label>
                <Select
                  options={locationOptions}
                  value={modal.data.location_id}
                  onChange={(val) => setModal((p) => ({ ...p, data: { ...p.data, location_id: val } }))}
                  placeholder="Select a location"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
              <Button variant="outline" size="sm" onClick={closeModal}>Cancel</Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center">
            <div className="text-lg font-semibold mb-3">Delete</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Department?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button size="sm" onClick={() => handleDelete(deleteId)}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
