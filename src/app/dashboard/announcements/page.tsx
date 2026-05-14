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

export default function AnnouncementsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [userRole, setUserRole] = useState<number | null>(null);

  useEffect(() => {
    fetchData();
    fetchTypes();
    fetchUserRole();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/announcements");
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch announcements:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTypes = async () => {
    try {
      const res = await fetch("/api/admin/types?category=announcement");
      const data = await res.json();
      setTypes(data.map((t: any) => ({ label: t.name, value: t.name })));
    } catch (error) {
      console.error("Failed to fetch types:", error);
    }
  };

  const fetchUserRole = async () => {
    try {
      const res = await fetch("/api/admin/me");
      const data = await res.json();
      setUserRole(data.roleId);
    } catch (error) {
      console.error("Failed to fetch user role:", error);
    }
  };

  const isAdmin = userRole === 4 || userRole === 6;

  const handleOpenModal = (item: any = null) => {
    if (!isAdmin) return;
    setCurrentItem(item || {
      title: "",
      type: "",
      start_date: "",
      end_date: "",
      description: ""
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = currentItem.announcement_id ? "PUT" : "POST";
    const url = currentItem.announcement_id ? `/api/announcements/${currentItem.announcement_id}` : "/api/announcements";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentItem),
      });

      if (res.ok) {
        toast.success(currentItem.announcement_id ? "Announcement updated" : "Announcement created");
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
    if (!isAdmin) return;
    if (!confirm("Are you sure you want to delete this?")) return;

    try {
      const res = await fetch(`/api/announcements/${id}`, { method: "DELETE" });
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
      <PageBreadCrumb pageTitle="Announcement Management" />
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => handleOpenModal()}>Add Announcement</Button>
        </div>
      )}

      <ComponentCard title="Announcements">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Title</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Type</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Start Date</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">End Date</TableCell>
                {isAdmin && <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400 text-right">Actions</TableCell>}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((item) => (
                <TableRow key={item.announcement_id}>
                  <TableCell className="px-5 py-4 text-start text-theme-sm">{item.title}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{item.type}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.start_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(item.end_date).toLocaleDateString()}</TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>Edit</Button>
                        <Button size="sm" variant="danger" onClick={() => handleDelete(item.announcement_id)}>Delete</Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {items.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 5 : 4} className="text-center py-4 text-gray-500">No announcements found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </ComponentCard>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-[500px]">
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">{currentItem?.announcement_id ? "Edit Announcement" : "Add Announcement"}</h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label>Title*</Label>
              <InputField
                value={currentItem?.title || ""}
                onChange={(e) => setCurrentItem({ ...currentItem, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Announcement Type*</Label>
              <Select
                options={types}
                value={currentItem?.type}
                onChange={(val) => setCurrentItem({ ...currentItem, type: val })}
                placeholder="Select Type"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Date*</Label>
                <InputField
                  type="date"
                  value={currentItem?.start_date ? currentItem.start_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, start_date: e.target.value })}
                />
              </div>
              <div>
                <Label>End Date*</Label>
                <InputField
                  type="date"
                  value={currentItem?.end_date ? currentItem.end_date.split('T')[0] : ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, end_date: e.target.value })}
                />
              </div>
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
