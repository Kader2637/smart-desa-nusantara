import React from "react";
import { DashboardShell } from "@/components/DashboardShell";

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell roleType="seller">{children}</DashboardShell>;
}
