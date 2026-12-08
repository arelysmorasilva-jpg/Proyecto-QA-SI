import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { Tabs } from "./Tabs";
import { SyncBoton } from "./SyncBoton";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = { title: "Mesa QA", description: "Casos, observaciones y Trello de QA TESI" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={archivo.variable}>
      <body>
        <header className="bar">
          <a className="logo" href="/casos"><i />Mesa QA</a>
          <Tabs />
          <SyncBoton />
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
