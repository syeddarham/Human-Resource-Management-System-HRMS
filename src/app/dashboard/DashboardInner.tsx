"use client";
import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import DashboardSidebar from "@/layout/DashboardSidebar";

export default function DashboardInner({ children }: { children: React.ReactNode }) {
  const { isExpanded } = useSidebar();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <DashboardSidebar />
      {/* Main area shifts based on sidebar width */}
      <div
        className={`flex flex-col flex-1 overflow-hidden transition-all duration-300 ${
          isExpanded ? "lg:ml-64" : "lg:ml-[72px]"
        }`}
      >
        <AppHeader />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
