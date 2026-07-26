import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FactSwipe",
  description: "Daily fake-news recognition training",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

