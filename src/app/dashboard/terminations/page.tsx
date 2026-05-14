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

export default function TerminationsPage() {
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
      const res = await fetch("/api/terminations");
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch terminations:", error);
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
      const res = await fetch("/api/admin/types?category=termination");
      const data = await res.json();
      setTypes(data.map((t: any) => ({ label: t.name, value: t.name })));
    } catch (error) {
      console.error("Failed to fetch types:", error);
    }
  };

  const handleOpenModal = (item: any = null) => {
    setCurrentItem(item || {
      employee_id: "",
      type: "",
      termination_date: "",
      notice_date: "",
      description: "",
      status: "Active"
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    const method = currentItem.termination_id ? "PUT" : "POST";
    const url = currentItem.termination_id ? `/api/terminations/${currentItem.termination_id}` : "/api/terminations";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentItem),
      });

      if (res.ok) {
        toast.success(currentItem.termination_id ? "Termination updated" : "Termination created");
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
      const res = await fetch(`/api/terminations/${id}`, { method: "DELETE" });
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
      <PageBreadCrumb pageTitle="Termination Management" />
      <div className="mb-4 flex justify-end">
        <Button onClick={() => handleOpenModal()}>Add Termination</Button>
      </div>

      <ComponentCard title="Terminations">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Employee</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Type</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Date</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Status</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((item) => (
                <TableRow key={item.termination_id}>
                  <TableCell className="px-5 py-4 text-start text-theme-sm">{item.employee_name}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.type}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.termination_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.status}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(item.termination_id)}>Delete</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4 text-gray-500">No records found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </ComponentCard>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-[500px]">
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">{currentItem?.termination_id ? "Edit Termination" : "Add Termination"}</h3>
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
              <Label>Termination Type*</Label>
              <Select
                options={types}
                value={currentItem?.type}
                onChange={(val) => setCurrentItem({ ...currentItem, type: val })}
                placeholder="Select Type"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Termination Date*</Label>
                <InputField
                  type="date"
                  value={currentItem?.termination_date ? currentItem.termination_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, termination_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Notice Date</Label>
                <InputField
                  type="date"
                  value={currentItem?.notice_date ? currentItem.notice_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, notice_date: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Status</Label>
              <Select
                options={[
                  { label: "Active", value: "Active" },
                  { label: "Inactive", value: "Inactive" },
                ]}
                value={currentItem?.status}
                onChange={(val) => setCurrentItem({ ...currentItem, status: val })}
              />
            </div>
            <div>
              <Label>Description</Label>
              <TextArea
                value={currentItem?.description || ""}
                onChange={(val) => setCurrentItem({ ...currentItem, description: val })}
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
