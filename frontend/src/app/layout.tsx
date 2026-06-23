import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ClerkProvider } from "@clerk/nextjs";
import { AuthNav } from "@/components/auth-nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Enterprise KB Chatbot",
  description: "Enterprise knowledge assistant with chat and authentication",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
    >
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
      >
        <body className="relative min-h-screen flex flex-col overflow-visible perspective-screen bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.14),transparent_22%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.16),transparent_28%),linear-gradient(180deg,#020617_0%,#050b18_100%)] text-foreground">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute left-[-10%] top-10 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl blob-glow"></div>
            <div className="absolute right-[-12%] top-32 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-3xl shape-spin"></div>
            <div className="absolute left-1/2 top-[30%] h-80 w-80 -translate-x-1/2 rounded-full bg-cyan-400/10 blur-3xl"></div>
          </div>
          <div className="sticky top-0 z-50 border-b border-white/15 bg-slate-950/95 backdrop-blur-2xl shadow-[0_24px_80px_rgba(15,23,42,0.16)]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
              <Link href="/chat" className="text-lg font-semibold text-white transition hover:text-sky-300">
                Enterprise KB
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/chat"
                  className="rounded-full border border-white/15 bg-slate-950/80 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-900/95"
                >
                  Chat
                </Link>
                <AuthNav />
              </div>
            </div>
          </div>
          <Toaster />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
