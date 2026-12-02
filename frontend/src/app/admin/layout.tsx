import React from "react";
import type { Metadata } from "next";
import { AdminStoreProvider } from "@/components/admin/AdminStoreProvider";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: {
    default: "Admin CMS | Sunflower News",
    template: "%s | Admin CMS",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminStoreProvider>
      <AdminShell>{children}</AdminShell>
    </AdminStoreProvider>
  );
}
