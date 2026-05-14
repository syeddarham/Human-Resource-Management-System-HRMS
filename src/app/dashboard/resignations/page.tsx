"use client";
import React, { useEffect, useState } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import InputField from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import { toast } from "react-hot-toast";

export default function ResignationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
    fetchEmployees();
    fetchTypes();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/resignations");
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch resignations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees");
      const data = await res.json();
      setEmployees(data.map((e: any) => ({ label: `${e.first_name} ${e.last_name}`, value: e.employee_id.toString() })));
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const fetchTypes = async () => {
    try {
      const res = await fetch("/api/admin/types?category=resignation");
      const data = await res.json();
      setTypes(data.map((t: any) => ({ label: t.name, value: t.type_id.toString() })));
    } catch (error) {
      console.error("Failed to fetch types:", error);
    }
  };

  const handleOpenModal = (item: any = null) => {
    setCurrentItem(item || {
      employee_id: "",
      resignation_type_id: "",
      resignation_date: "",
      last_working_date: "",
      notes: "",
      status: "Pending"
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    const method = currentItem.resignation_id ? "PUT" : "POST";
    const url = currentItem.resignation_id ? `/api/resignations/${currentItem.resignation_id}` : "/api/resignations";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentItem),
      });

      if (res.ok) {
        toast.success(currentItem.resignation_id ? "Resignation updated" : "Resignation created");
        setIsModalOpen(false);
        fetchData();
      } else {
        const err = await res.json().catch(() => ({ message: "Operation failed" }));
        toast.error(err.message || "Operation failed");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this?")) return;

    try {
      const res = await fetch(`/api/resignations/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Deleted");
        fetchData();
      } else {
        toast.error("Delete failed");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  return (
    <div className="p-6">
      <PageBreadCrumb pageTitle="Resignation Management" />
      <div className="mb-4 flex justify-end">
        <Button onClick={() => handleOpenModal()}>Add Resignation</Button>
      </div>

      <ComponentCard title="Resignations">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Employee</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Type</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Date</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Last Working Day</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Status</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((item) => (
                <TableRow key={item.resignation_id}>
                  <TableCell className="px-5 py-4 text-start text-theme-sm">{item.employee_name}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.resignation_type}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.resignation_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.last_working_date ? new Date(item.last_working_date).toLocaleDateString() : "-"}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.status}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(item.resignation_id)}>Delete</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4 text-gray-500">No records found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </ComponentCard>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-[500px]">
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">{currentItem?.resignation_id ? "Edit Resignation" : "Add Resignation"}</h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label>Employee*</Label>
              <Select
                options={employees}
                value={currentItem?.employee_id?.toString()}
                onChange={(val) => setCurrentItem({ ...currentItem, employee_id: val })}
                placeholder="Select Employee"
              />
            </div>
            <div>
              <Label>Resignation Type*</Label>
              <Select
                options={types}
                value={currentItem?.resignation_type_id?.toString()}
                onChange={(val) => setCurrentItem({ ...currentItem, resignation_type_id: val })}
                placeholder="Select Type"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Resignation Date*</Label>
                <InputField
                  type="date"
                  value={currentItem?.resignation_date ? currentItem.resignation_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, resignation_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Last Working Day</Label>
                <InputField
                  type="date"
                  value={currentItem?.last_working_date ? currentItem.last_working_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, last_working_date: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Status</Label>
              <Select
                options={[
                  { label: "Pending", value: "Pending" },
                  { label: "Approved", value: "Approved" },
                  { label: "Rejected", value: "Rejected" },
                ]}
                value={currentItem?.status}
                onChange={(val) => setCurrentItem({ ...currentItem, status: val })}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <TextArea
                value={currentItem?.notes || ""}
                onChange={(val) => setCurrentItem({ ...currentItem, notes: val })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
