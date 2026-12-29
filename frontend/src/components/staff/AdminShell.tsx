"use client";

import { CashierShell } from "./CashierShell";

// Semua halaman staff memakai satu workspace Cashier. Customer hanya memakai halaman order publik.
export function AdminShell({ children, title }: { children: React.ReactNode; title: string; eyebrow?: string }) {
  return <CashierShell title={title}>{children}</CashierShell>;
}
