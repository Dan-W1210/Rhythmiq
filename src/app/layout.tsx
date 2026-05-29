import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rhythmiq",
  description: "Rhythmiq Mobile App",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja"> {/* ← ここを確実に日本語(ja)にしています */}
      <body className={inter.className}>{children}</body>
    </html>
  );
}