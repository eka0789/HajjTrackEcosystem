import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";

// Semua rute dirender dinamis: nonce CSP per-request dari middleware harus
// menempel pada skrip inline Next.js — halaman yang di-prerender statis
// tidak bisa memakai nonce (skripnya akan terblokir browser).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://hajjtrack.id"),
  title: "HajjTrack — Smart Hajj & Umrah Ecosystem",
  description:
    "HajjTrack adalah ecosystem digital untuk membantu monitoring, komunikasi, dan emergency support jamaah Haji dan Umrah.",
  keywords: [
    "HajjTrack",
    "Haji",
    "Umrah",
    "Pelacak Jamaah",
    "Smart Wearable Hajj",
    "Monitoring Jamaah",
    "KBIH",
    "Travel Haji",
    "Emergency SOS",
  ],
  authors: [{ name: "HajjTrack Ecosystem Team" }],
  openGraph: {
    title: "HajjTrack — Smart Hajj & Umrah Ecosystem",
    description:
      "Platform terintegrasi pelacakan real-time, smart wearable BLE, dan emergency support jamaah haji & umrah.",
    url: "https://hajjtrack.id",
    siteName: "HajjTrack Ecosystem",
    images: [
      {
        url: "/mockups/command-center.png",
        width: 1200,
        height: 630,
        alt: "HajjTrack Command Center",
      },
    ],
    locale: "id_ID",
    type: "website",
  },
  // Icon tab browser: otomatis diambil dari file berbasis di src/app/
  // (favicon.ico, icon.png, apple-icon.png) — jadi tidak perlu deklarasi manual.
};

export const viewport: Viewport = {
  themeColor: "#005440",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className={cn("antialiased bg-surface text-on-surface")}>
        {children}
      </body>
    </html>
  );
}
