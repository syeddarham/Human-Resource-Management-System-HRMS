import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import { SidebarProvider } from "@/context/SidebarContext";
import { BrandingProvider } from "@/context/BrandingContext";
import DashboardInner from "./DashboardInner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;

  if (!token) redirect("/");

  const payload = verifyAuthToken(token);
  if (!payload) redirect("/");

  if (payload.roleName === "Super Admin") redirect("/super-admin/companies");

  return (
    <BrandingProvider>
      <SidebarProvider>
        <DashboardInner>{children}</DashboardInner>
      </SidebarProvider>
    </BrandingProvider>
  );
}
