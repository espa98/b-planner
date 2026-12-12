import type { Metadata, Viewport } from "next";
import { Gaegu, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// 디자인 가이드의 본문 폰트는 Pretendard 지만, 시안에서는 구글 폰트의 Noto Sans KR 로 대신합니다.
const sans = Noto_Sans_KR({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "700"] });
const hand = Gaegu({ variable: "--font-hand", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "B-Planner",
  description: "나만의 파스텔 디지털 플래너",
};

export const viewport: Viewport = {
  themeColor: "#FBF8F3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${sans.variable} ${hand.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
