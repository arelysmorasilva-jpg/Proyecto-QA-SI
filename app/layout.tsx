import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { prisma } from "@/lib/db";
import { trelloConfigurado } from "@/lib/trello";
import { enlacesProyecto } from "@/lib/tesi";
import { Tabs } from "./Tabs";
import { SyncBoton } from "./SyncBoton";
import { TemaBoton } from "./TemaBoton";
import { IcoEnlace } from "./Iconos";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-tesi" });

export const metadata: Metadata = { title: "Mesa QA · TESI San Isidro", description: "Casos de prueba, reportes QA y Trello de QA TESI San Isidro" };

// Aplica el tema guardado antes de pintar, para que no parpadee.
const temaInicial = `try{var t=localStorage.getItem("mesaqa-tema");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const proyecto = await prisma.proyecto.findFirst({ orderBy: { id: "asc" } });
  const ultima = await prisma.ticket.findFirst({ where: { sincronizado: { not: null } }, orderBy: { sincronizado: "desc" } });
  const enlaces = proyecto ? enlacesProyecto(proyecto) : [];
  return (
    <html lang="es" className={jakarta.variable} suppressHydrationWarning>
      <body>
        <Script id="tema-inicial" strategy="beforeInteractive">{temaInicial}</Script>
        <div className="shell">
          <aside className="side">
            <a className="marca" href="/casos"><b>TESI</b><small>San Isidro · Mesa QA</small></a>
            {proyecto && <div className="proy"><small>Trámite en prueba</small><b>{proyecto.nombre}</b></div>}
            <Tabs dashboardUrl={process.env.DASHBOARD_URL || undefined} />
            {enlaces.length > 0 && (
              <div className="enlaces">
                <h3>Del proyecto</h3>
                {enlaces.map((e) => <a key={e.label} href={e.href} target="_blank" rel="noreferrer"><IcoEnlace />{e.label}</a>)}
              </div>
            )}
            <div className="side-pie">
              <div className="fila-pie"><SyncBoton /><TemaBoton /></div>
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
