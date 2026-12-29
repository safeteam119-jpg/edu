import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "다이소 안전보건교육일지",
  description: "매장 안전보건교육일지 작성 · 저장 · PDF 다운로드"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-gray-100 min-h-screen text-gray-900">
        <Nav />
        <main className="max-w-6xl mx-auto px-3 sm:px-6 py-6">{children}</main>
      </body>
    </html>
  );
}
