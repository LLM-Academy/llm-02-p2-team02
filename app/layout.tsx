import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SERVICE } from "@/lib/brand";

export const metadata: Metadata = {
  title: SERVICE.name,
  icons: { icon: SERVICE.icon, apple: SERVICE.icon },
  description: `생활지원사·전담복지사를 돕는 AI 서비스 · ${SERVICE.name}`,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
