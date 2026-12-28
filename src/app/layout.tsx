import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HydroFlow — Theo dõi uống nước & Nhắc nhở thông minh",
  description:
    "Ứng dụng PWA giúp bạn duy trì thói quen uống đủ nước mỗi ngày với nhắc nhở thông minh, hệ số bù nước và đồng bộ đa thiết bị.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HydroFlow",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0ea5e9",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="font-sans antialiased text-slate-900 selection:bg-sky-200 selection:text-sky-900">
        {children}
      </body>
    </html>
  );
}
