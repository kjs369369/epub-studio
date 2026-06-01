import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EPUB Studio — PDF·워드를 EPUB으로",
  description: "PDF나 워드 전자책을 브라우저에서 EPUB으로 변환하고 편집하세요.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
