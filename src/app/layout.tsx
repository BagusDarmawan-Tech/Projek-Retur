import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import EnterKeyHandler from "@/components/EnterKeyHandler";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Warehouse - Sistem Manajemen Gudang",
  description: "Sistem manajemen gudang: retur, opening, closing, dan pencatatan resi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <EnterKeyHandler />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: '#27272a',
              color: '#f4f4f5',
              border: '1px solid #3f3f46',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#27272a' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#27272a' } },
          }}
        />
        {children}
      </body>
    </html>
  );
}
