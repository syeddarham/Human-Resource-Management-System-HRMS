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
type Department = { department_id: number; dept_name: string; location_id: number };
type Designation = { designation_id: number; designation_name: string; department_name: string; location_name: string; department_id: number; location_id: number };

export default function DesignationsPage() {
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: { designation_id?: number; designation_name: string; department_id: string; location_id: string } }>({
    open: false, mode: "add", data: { designation_name: "", department_id: "", location_id: "" },
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchDesignations = useCallback(async () => {
    const res = await fetch(`/api/admin/designations?search=${encodeURIComponent(search)}`);
    if (res.ok) setDesignations(await res.json());
  }, [search]);

  useEffect(() => { fetchDesignations(); }, [fetchDesignations]);

  useEffect(() => {
    fetch("/api/admin/locations").then((r) => r.json()).then(setLocations);
    fetch("/api/admin/departments").then((r) => r.json()).then(setDepartments);
  }, []);

  const locationOptions = [
    ...locations.map((l) => ({ value: String(l.location_id), label: l.name })),
  ];

  // Filter departments based on selected location
  const filteredDepartments = modal.data.location_id
    ? departments.filter(d => String(d.location_id) === modal.data.location_id)
    : departments;

  const departmentOptions = [
    ...filteredDepartments.map((d) => ({ value: String(d.department_id), label: d.dept_name })),
  ];

  const openAdd = () => setModal({ open: true, mode: "add", data: { designation_name: "", department_id: "", location_id: "" } });
  const openEdit = (d: Designation) => setModal({ open: true, mode: "edit", data: { designation_id: d.designation_id, designation_name: d.designation_name, department_id: String(d.department_id), location_id: String(d.location_id) } });
  const closeModal = () => setModal((p) => ({ ...p, open: false }));

  const handleSave = async () => {
    if (!modal.data.designation_name || !modal.data.location_id || !modal.data.department_id) {
      alert("Name, Location, and Department are required.");
      return;
    }

    setSaving(true);
    const isEdit = modal.mode === "edit";
    const url = isEdit ? `/api/admin/designations/${modal.data.designation_id}` : "/api/admin/designations";
    await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        designation_name: modal.data.designation_name,
        department_id: modal.data.department_id,
        location_id: modal.data.location_id,
      }),
    });
    setSaving(false);
    closeModal();
    fetchDesignations();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/designations/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchDesignations();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageBreadcrumb pageTitle="Designations" />
        <Button size="sm" onClick={openAdd}>+ Add Designation</Button>
      </div>

      {/* Search */}
      <ComponentCard title="Search">
        <div className="max-w-sm">
          <Label>Designation Name</Label>
          <Input placeholder="Search designations..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </ComponentCard>

      {/* Table */}
      <ComponentCard title={`Designations (${designations.length})`}>
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  {["Designation Name", "Department", "Location", "Actions"].map((h) => (
                    <TableCell key={h} isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">{h}</TableCell>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {designations.length === 0 ? (
                  <TableRow>
                    <TableCell className="px-4 py-8 text-center text-gray-400" colSpan={4}>
                      No designations yet. Click &ldquo;Add Designation&rdquo; to get started.
                    </TableCell>
                  </TableRow>
                ) : designations.map((des) => (
                  <TableRow key={des.designation_id}>
                    <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">{des.designation_name}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{des.department_name}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{des.location_name}</TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(des)} className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors">Edit</button>
                        <button onClick={() => setDeleteId(des.designation_id)} className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors">Delete</button>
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
                {modal.mode === "add" ? "Add Designation" : "Edit Designation"}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">X</button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              <div>
                <Label>Designation Name <span className="text-error-500">*</span></Label>
                <Input
                  value={modal.data.designation_name}
                  onChange={(e) => setModal((p) => ({ ...p, data: { ...p.data, designation_name: e.target.value } }))}
                  placeholder="e.g. Software Engineer"
                />
              </div>
              <div>
                <Label>Location <span className="text-error-500">*</span></Label>
                <Select
                  options={locationOptions}
                  value={modal.data.location_id}
                  onChange={(val) => {
                    // Reset department if location changes, because departments are usually tied to locations
                    setModal((p) => ({ ...p, data: { ...p.data, location_id: val, department_id: "" } }))
                  }}
                  placeholder="Select a location"
                />
              </div>
              <div>
                <Label>Department <span className="text-error-500">*</span></Label>
                <Select
                  options={departmentOptions}
                  value={modal.data.department_id}
                  onChange={(val) => setModal((p) => ({ ...p, data: { ...p.data, department_id: val } }))}
                  placeholder={modal.data.location_id ? "Select a department" : "Select location first"}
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
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Designation?</h3>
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
