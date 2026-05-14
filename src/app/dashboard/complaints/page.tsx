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

export default function ComplaintsPage() {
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
      const res = await fetch("/api/complaints");
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch complaints:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees");
      const data = await res.json();
      const mapped = data.map((e: any) => ({ label: `${e.first_name} ${e.last_name}`, value: e.employee_id.toString() }));
      setEmployees(mapped);
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const fetchTypes = async () => {
    try {
      const res = await fetch("/api/admin/types?category=complaint");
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
      complaint_date: "",
      complaint_against: "",
      title: "",
      description: "",
      status: "Pending"
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = currentItem.complaint_id ? "PUT" : "POST";
    const url = currentItem.complaint_id ? `/api/complaints/${currentItem.complaint_id}` : "/api/complaints";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentItem),
      });

      if (res.ok) {
        toast.success(currentItem.complaint_id ? "Complaint updated" : "Complaint created");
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
      const res = await fetch(`/api/complaints/${id}`, { method: "DELETE" });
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
      <PageBreadCrumb pageTitle="Complaint Management" />
      <div className="mb-4 flex justify-end">
        <Button onClick={() => handleOpenModal()}>Add Complaint</Button>
      </div>

      <ComponentCard title="Complaints">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">From</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Against</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Title</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Type</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Date</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((item) => (
                <TableRow key={item.complaint_id}>
                  <TableCell className="px-5 py-4 text-start text-theme-sm">{item.employee_name}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.complaint_against_name || "-"}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.title}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.type}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.complaint_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(item.complaint_id)}>Delete</Button>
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
          <h3 className="text-lg font-semibold mb-4">{currentItem?.complaint_id ? "Edit Complaint" : "Add Complaint"}</h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label>Complaint From*</Label>
              <Select
                options={employees}
                value={currentItem?.employee_id?.toString()}
                onChange={(val) => setCurrentItem({ ...currentItem, employee_id: val })}
                placeholder="Select Employee"
              />
            </div>
            <div>
              <Label>Complaint Against</Label>
              <Select
                options={employees}
                value={currentItem?.complaint_against?.toString()}
                onChange={(val) => setCurrentItem({ ...currentItem, complaint_against: val })}
                placeholder="Select Employee"
              />
            </div>
            <div>
              <Label>Complaint Type*</Label>
              <Select
                options={types}
                value={currentItem?.type}
                onChange={(val) => setCurrentItem({ ...currentItem, type: val })}
                placeholder="Select Type"
              />
            </div>
            <div>
              <Label>Title*</Label>
              <InputField
                value={currentItem?.title || ""}
                onChange={(e) => setCurrentItem({ ...currentItem, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Complaint Date*</Label>
              <InputField
                type="date"
                value={currentItem?.complaint_date ? currentItem.complaint_date.split('T')[0] : ""}
                onChange={(e) => setCurrentItem({ ...currentItem, complaint_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select
                options={[
                  { label: "Pending", value: "Pending" },
                  { label: "Resolved", value: "Resolved" },
                  { label: "Rejected", value: "Rejected" },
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
              <Button type="submit">Save</Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
