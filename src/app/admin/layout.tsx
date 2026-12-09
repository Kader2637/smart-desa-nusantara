import React from "react";
import { DashboardShell } from "@/components/DashboardShell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell roleType="admin">{children}</DashboardShell>;
}
