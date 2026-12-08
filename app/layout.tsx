import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { prisma } from "@/lib/db";
import { trelloConfigurado } from "@/lib/trello";
import { Tabs } from "./Tabs";
import { SyncBoton } from "./SyncBoton";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = { title: "Mesa QA", description: "Casos, observaciones y Trello de QA TESI" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const proyecto = await prisma.proyecto.findFirst({ orderBy: { id: "asc" } });
  const ultima = await prisma.ticket.findFirst({ where: { sincronizado: { not: null } }, orderBy: { sincronizado: "desc" } });
  return (
    <html lang="es" className={inter.variable}>
      <body>
        <div className="shell">
          <aside className="side">
            <a className="marca" href="/casos"><span>QA</span>Mesa QA</a>
            {proyecto && <div className="proy"><small>Proyecto</small><b>{proyecto.nombre}</b></div>}
            <Tabs />
            <div className="side-pie">
              <SyncBoton />
              <span className="kv">
                {!trelloConfigurado() ? "Trello sin configurar"
                  : ultima?.sincronizado ? `Última sincronización: ${ultima.sincronizado.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}`
                  : "Trello todavía no se sincronizó"}
              </span>
            </div>
          </aside>
          <main className="contenido">{children}</main>
        </div>
      </body>
    </html>
  );
}
