// Valores válidos de cada campo. Son los mismos que la planilla actual.

export const ESTADOS_QA = ["Pendiente", "Validado", "Falló", "Bloqueado", "N/A", "Revision"] as const;
export const ESTADOS_EJECUCION = ["Validado", "Falló", "Bloqueado", "N/A"] as const;
export const ESTADOS_DEV = ["Pendiente", "En desarrollo", "Listo", "Validado"] as const;
export const CRITICIDADES = ["CRITICA", "ALTA", "MEDIA", "BAJA"] as const;
export const TIPOS_REPORTE = ["Bug", "Mejora", "Requerimiento"] as const;
/** Nombre del tipo en el título de la card: las mejoras siguen saliendo como "Propuesta de mejora". */
export const tipoEnCard = (t: string) => (t === "Mejora" ? "Propuesta de mejora" : t);
/** Lleva los textos de la planilla a Bug, Mejora o Requerimiento. */
export const normalizarTipo = (t: string) => (/mejora/i.test(t) ? "Mejora" : /requer/i.test(t) ? "Requerimiento" : "Bug");
export const CAUSAS = ["Funcional", "Redacción", "Estilos"] as const;
export const PRIORIDADES = ["Alta", "Media", "Baja"] as const;
export const TIPOS_CASO = ["Positivo", "Negativo", "Subsanación"] as const;
export const PERSONERIAS = ["Común", "Persona física", "Persona jurídica"] as const;

/** Próximo ID de cada serie existente: CO-61 → CO-62, PJ-S07 → PJ-S08. */
export function proximosIds(codigos: string[]): string[] {
  const max = new Map<string, { n: number; ancho: number }>();
  for (const c of codigos) {
    const m = c.match(/^(.*?)(\d+)$/);
    if (!m) continue;
    const prev = max.get(m[1]);
    const n = Number(m[2]);
    if (!prev || n > prev.n) max.set(m[1], { n, ancho: m[2].length });
  }
  return [...max.entries()].map(([pre, { n, ancho }]) => pre + String(n + 1).padStart(ancho, "0")).sort();
}

export type EstadoQA = (typeof ESTADOS_QA)[number];

/** Clase CSS de la etiqueta de cada estado (QA o DEV). */
export function claseSello(estado: string): string {
  switch (estado) {
    case "Validado": return "badge v";
    case "Falló": return "badge f";
    case "Bloqueado": return "badge b";
    case "Revision":
    case "Listo": return "badge r";
    case "En desarrollo": return "badge b";
    default: return "badge";
  }
}

/** Clase CSS del indicador de prioridad. */
export function clasePrioridad(p: string): string {
  const k = p.toLowerCase();
  return "prio" + (k === "alta" || k === "media" || k === "baja" ? ` ${k}` : "");
}

/** "1. Ingresar…\n2. Elegir…" → ["Ingresar…", "Elegir…"] */
export function partirPasos(pasos: string | null | undefined): string[] {
  return (pasos ?? "").split(/\n+/).map((s) => s.replace(/^\s*\d+[.)-]\s*/, "").trim()).filter(Boolean);
}

/** Normaliza lo que viene de la planilla: "Revisión", "fallo", "na"... */
export function normalizarEstado(v: unknown): EstadoQA {
  const s = String(v ?? "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (s.startsWith("valid")) return "Validado";
  if (s.startsWith("fall")) return "Falló";
  if (s.startsWith("bloq")) return "Bloqueado";
  if (s === "n/a" || s === "na" || s === "no aplica") return "N/A";
  if (s.startsWith("revis")) return "Revision";
  return "Pendiente";
}
