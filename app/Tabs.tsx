"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IcoCasos, IcoDashboard, IcoEnlace, IcoMas, IcoObs, IcoResumen } from "./Iconos";

const TABS = [
  { href: "/casos", label: "Casos de prueba", icono: <IcoCasos /> },
  { href: "/casos/nuevo", label: "Nuevo caso", icono: <IcoMas /> },
  { href: "/observaciones", label: "Observaciones", icono: <IcoObs /> },
  { href: "/resumen", label: "Resumen", icono: <IcoResumen /> },
];

export function Tabs({ dashboardUrl }: { dashboardUrl?: string }) {
  const path = usePathname();
  // La sección activa es la de ruta más larga que coincide.
  const activa = TABS.filter((t) => path === t.href || path.startsWith(t.href + "/")).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="nav" aria-label="Secciones">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === activa ? "page" : undefined}>{t.icono}{t.label}</Link>
      ))}
      {dashboardUrl && (
        <a href={dashboardUrl} target="_blank" rel="noreferrer" className="externo" title="Se abre en una pestaña nueva">
          <IcoDashboard />Dashboard<span className="ext" aria-label="(se abre en una pestaña nueva)"><IcoEnlace /></span>
        </a>
      )}
    </nav>
  );
}
