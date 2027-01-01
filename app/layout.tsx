import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Library Manager · Презентация C++17 и Веб-демо",
  description:
    "Интерактивная визуальная презентация и технический атлас оригинального проекта на C++17 (Project-1): 3D/2D архитектура, раскладка памяти, симуляторы алгоритмов, журнал сохранения и справочник всех 162 функций.",
  openGraph: {
    title: "Library Manager · Презентация C++17 и Веб-демо",
    description:
      "Интерактивная визуальная презентация и технический атлас оригинального проекта на C++17 (Project-1) с 3D/2D картой архитектуры и справочником 162 функций.",
  },
};

const LOCALE_BOOTSTRAP = [
  '(function(){try{',
  'if(location.pathname.indexOf("/demo")!==0)return;',
  'var s=localStorage.getItem("project1_library_manager_v1:locale");',
  'var m=document.cookie.match(/(?:^|; )project1_library_manager_v1_locale=(en|ru)(?:;|$)/);',
  'var c=m?m[1]:"en";',
  'if((s==="ru"||s==="en")&&s!==c){document.documentElement.classList.add("locale-pending");}',
  'if(s==="ru"||s==="en"){document.documentElement.lang=s;}',
  '}catch(e){}})();',
].join("");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_BOOTSTRAP }} />
      </head>
      <body className="bg-[#0B1120] text-slate-100 antialiased selection:bg-sky-500/25 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
