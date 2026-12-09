import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastContainer } from "@/components/Toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Smart Desa Nusantara - Admin & Seller Dashboard",
  description: "Panel Manajemen Operasional & Marketplace Smart Desa Nusantara",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="antialiased bg-[#F8FAFC] text-[#111827]">
        <ToastContainer />
        {children}
      </body>
    </html>
  );
}
