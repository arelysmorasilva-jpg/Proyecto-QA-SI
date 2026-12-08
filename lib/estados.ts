// Valores válidos de cada campo. Son los mismos que la planilla actual.

export const ESTADOS_QA = ["Pendiente", "Validado", "Falló", "Bloqueado", "N/A", "Revision"] as const;
export const ESTADOS_EJECUCION = ["Validado", "Falló", "Bloqueado", "N/A"] as const;
export const ESTADOS_DEV = ["Pendiente", "En desarrollo", "Listo", "Validado"] as const;
export const CRITICIDADES = ["CRITICA", "ALTA", "MEDIA", "BAJA"] as const;
export const TIPOS_REPORTE = ["Bug", "Propuesta de mejora"] as const;
export const CAUSAS = ["Funcional", "Redacción", "Estilos"] as const;
export const PRIORIDADES = ["Alta", "Media", "Baja"] as const;

export type EstadoQA = (typeof ESTADOS_QA)[number];

/** Clase CSS del sello de cada estado. */
export function claseSello(estado: string): string {
  switch (estado) {
    case "Validado": return "st v";
    case "Falló": return "st f";
    case "Bloqueado": return "st b";
    case "Revision": return "st r";
    default: return "st";
  }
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
