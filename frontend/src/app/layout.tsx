import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Levain & Co — QR Ordering",
  description: "Pemesanan menu Levain & Co melalui QR Code meja",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id" suppressHydrationWarning><body>{children}</body></html>;
}

