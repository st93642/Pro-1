import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Library Manager · Презентация C++17 и Веб-демо",
  description:
    "Интерактивная визуальная презентация и технический атлас оригинального проекта на C++17 (Project-1): 3D/2D архитектура, раскладка памяти, симуляторы алгоритмов, WAL-журнал и справочник всех 162 функций.",
  openGraph: {
    title: "Library Manager · Презентация C++17 и Веб-демо",
    description:
      "Интерактивная визуальная презентация и технический атлас оригинального проекта на C++17 (Project-1) с 3D/2D картой архитектуры и справочником 162 функций.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="bg-[#0B1120] text-slate-100 antialiased selection:bg-sky-500/25 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
