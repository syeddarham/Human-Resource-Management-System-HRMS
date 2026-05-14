"use client";
import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import TextArea from "@/components/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import {
  Table, TableBody, TableCell, TableHeader, TableRow,
} from "@/components/ui/table";

type Location = {
  location_id: number;
  name: string;
  city: string;
  state: string;
  province: string;
  zip_code: string;
  country: string;
  phone: string;
  fax: string;
  address: string;
  notes: string;
};

const EMPTY_FORM: Omit<Location, "location_id"> = {
  name: "", city: "", state: "", province: "", zip_code: "",
  country: "", phone: "", fax: "", address: "", notes: "",
};

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [filters, setFilters] = useState({ name: "", city: "", country: "" });
  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: Partial<Location> }>({
    open: false, mode: "add", data: EMPTY_FORM,
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchLocations = useCallback(async () => {
    const q = new URLSearchParams({ name: filters.name, city: filters.city, country: filters.country });
    const res = await fetch(`/api/admin/locations?${q}`);
    if (res.ok) setLocations(await res.json());
  }, [filters]);

  useEffect(() => { fetchLocations(); }, [fetchLocations]);

  const openAdd = () => setModal({ open: true, mode: "add", data: { ...EMPTY_FORM } });
  const openEdit = (loc: Location) => setModal({ open: true, mode: "edit", data: { ...loc } });
  const closeModal = () => setModal((p) => ({ ...p, open: false }));
  const setField = (key: string, value: string) =>
    setModal((p) => ({ ...p, data: { ...p.data, [key]: value } }));

  const handleSave = async () => {
    setSaving(true);
    const isEdit = modal.mode === "edit";
    const url = isEdit ? `/api/admin/locations/${modal.data.location_id}` : "/api/admin/locations";
    await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(modal.data),
    });
    setSaving(false);
    closeModal();
    fetchLocations();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/locations/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchLocations();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageBreadcrumb pageTitle="Locations" />
        <Button size="sm" onClick={openAdd}>+ Add Location</Button>
      </div>

      {/* Filters */}
      <ComponentCard title="Search & Filter">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {["name", "city", "country"].map((f) => (
            <div key={f}>
              <Label>{f.charAt(0).toUpperCase() + f.slice(1)}</Label>
              <Input
                placeholder={`Filter by ${f}...`}
                value={(filters as any)[f]}
                onChange={(e) => setFilters((p) => ({ ...p, [f]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      </ComponentCard>

      {/* Table */}
      <ComponentCard title={`Locations (${locations.length})`}>
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  {["Name", "City", "State", "Country", "Phone", "Actions"].map((h) => (
                    <TableCell key={h} isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {locations.length === 0 ? (
                  <TableRow>
                    <TableCell className="px-4 py-8 text-center text-gray-400" colSpan={6}>
                      No locations yet. Click &ldquo;Add Location&rdquo; to get started.
                    </TableCell>
                  </TableRow>
                ) : locations.map((loc) => (
                  <TableRow key={loc.location_id}>
                    <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">{loc.name}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{loc.city || "—"}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{loc.state || "—"}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{loc.country || "—"}</TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 dark:text-gray-400">{loc.phone || "—"}</TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(loc)} className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors">Edit</button>
                        <button onClick={() => setDeleteId(loc.location_id)} className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors">Delete</button>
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
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {modal.mode === "add" ? "Add Location" : "Edit Location"}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">X</button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto no-scrollbar">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { key: "name", label: "Name *" }, { key: "city", label: "City" },
                  { key: "state", label: "State" }, { key: "province", label: "Province" },
                  { key: "zip_code", label: "ZIP / Postal Code" }, { key: "country", label: "Country" },
                  { key: "phone", label: "Phone" }, { key: "fax", label: "Fax" },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <Label>{label}</Label>
                    <Input
                      value={(modal.data as any)[key] ?? ""}
                      onChange={(e) => setField(key, e.target.value)}
                      placeholder={label.replace(" *", "")}
                    />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <Label>Address</Label>
                  <Input value={modal.data.address ?? ""} onChange={(e) => setField("address", e.target.value)} placeholder="Street address" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Notes (Optional)</Label>
                  <TextArea value={modal.data.notes ?? ""} onChange={(v) => setField("notes", v)} rows={3} placeholder="Any notes..." />
                </div>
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
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Location?</h3>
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
