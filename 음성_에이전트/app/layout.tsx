import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "방문 기록", description: "말로 남기는 방문 기록" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
