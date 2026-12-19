import "./globals.css";
import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
const h = Bricolage_Grotesque({ subsets: ["latin"], variable: "--fh" });
const b = Instrument_Sans({ subsets: ["latin"], variable: "--fb" });

export const metadata: Metadata = { title: "TechRox Email Marketing" };

export default function L({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${h.variable} ${b.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html:
          `try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <div className="aurora"><i /><i /><i /></div>
        {children}
      </body>
    </html>
  );
}