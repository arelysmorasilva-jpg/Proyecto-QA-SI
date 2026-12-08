"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/casos", label: "Casos E2E" },
  { href: "/observaciones", label: "Observaciones" },
  { href: "/resumen", label: "Resumen" },
];

export function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Secciones">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
