// Totales con la misma fórmula que la hoja Resumen de la planilla.
// % ejecutado = (Total − Pendiente) / Total
// % aprobado  = Validado / (Total − Pendiente − N/A)

export type Fila = { grupo: string; total: number; Pendiente: number; Validado: number; "Falló": number; Bloqueado: number; "N/A": number; Revision: number };

export function agrupar<T extends { estadoQA: string }>(items: T[], clave: (x: T) => string): Fila[] {
  const m = new Map<string, Fila>();
  for (const it of items) {
    const g = clave(it) || "Sin dato";
    const f = m.get(g) ?? { grupo: g, total: 0, Pendiente: 0, Validado: 0, "Falló": 0, Bloqueado: 0, "N/A": 0, Revision: 0 };
    f.total++;
    const e = it.estadoQA as keyof Fila;
    if (e in f && e !== "grupo" && e !== "total") (f[e] as number)++;
    m.set(g, f);
  }
  return [...m.values()];
}

export function porcentajes(f: Pick<Fila, "total" | "Pendiente" | "Validado" | "N/A">) {
  const ejecutado = f.total ? (f.total - f.Pendiente) / f.total : 0;
  const base = f.total - f.Pendiente - f["N/A"];
  const aprobado = base > 0 ? f.Validado / base : 0;
  return { ejecutado, aprobado };
}

export const pct = (x: number) => (x * 100).toFixed(1).replace(".", ",") + "%";
