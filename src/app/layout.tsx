import type { Metadata } from "next";
import "./globals.css";
import Footer from "@/components/Footer";

const SITE_URL = "https://epub-studio-ten.vercel.app";
const TITLE = "EPUB Studio — PDF·워드를 EPUB으로";
const DESC =
  "PDF나 워드 전자책을 브라우저에서 EPUB으로 변환하고 편집하세요. 파일은 서버로 전송되지 않습니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESC,
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: TITLE,
    description: DESC,
    siteName: "EPUB Studio",
    locale: "ko_KR",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "EPUB Studio — PDF·워드를 EPUB으로",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
    images: ["/og-image.png"],
  },
};

// 첫 페인트 전에 테마를 적용해 깜빡임(FOUC) 방지
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <Footer />
      </body>
    </html>
  );
}
