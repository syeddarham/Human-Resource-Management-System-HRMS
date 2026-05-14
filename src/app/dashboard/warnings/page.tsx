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

export default function WarningsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);

  useEffect(() => {
    fetchData();
    fetchEmployees();
    fetchTypes();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/warnings");
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch warnings:", error);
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
      const res = await fetch("/api/admin/types?category=warning");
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
      warning_date: "",
      subject: "",
      description: "",
      status: "Active"
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = currentItem.warning_id ? "PUT" : "POST";
    const url = currentItem.warning_id ? `/api/warnings/${currentItem.warning_id}` : "/api/warnings";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentItem),
      });

      if (res.ok) {
        toast.success(currentItem.warning_id ? "Warning updated" : "Warning created");
        setIsModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.message || "Operation failed");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this?")) return;

    try {
      const res = await fetch(`/api/warnings/${id}`, { method: "DELETE" });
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
      <PageBreadCrumb pageTitle="Warning Management" />
      <div className="mb-4 flex justify-end">
        <Button onClick={() => handleOpenModal()}>Add Warning</Button>
      </div>

      <ComponentCard title="Warnings">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Employee</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Type</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Subject</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Date</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((item) => (
                <TableRow key={item.warning_id}>
                  <TableCell className="px-5 py-4 text-start text-theme-sm">{item.employee_name}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.type}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.subject}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.warning_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(item.warning_id)}>Delete</Button>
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
          <h3 className="text-lg font-semibold mb-4">{currentItem?.warning_id ? "Edit Warning" : "Add Warning"}</h3>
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
              <Label>Warning Type*</Label>
              <Select
                options={types}
                value={currentItem?.type}
                onChange={(val) => setCurrentItem({ ...currentItem, type: val })}
                placeholder="Select Type"
              />
            </div>
            <div>
              <Label>Subject*</Label>
              <InputField
                value={currentItem?.subject || ""}
                onChange={(e) => setCurrentItem({ ...currentItem, subject: e.target.value })}
              />
            </div>
            <div>
              <Label>Warning Date*</Label>
              <InputField
                type="date"
                value={currentItem?.warning_date ? currentItem.warning_date.split('T')[0] : ""}
                onChange={(e) => setCurrentItem({ ...currentItem, warning_date: e.target.value })}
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
              <Button type="submit">Save</Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
