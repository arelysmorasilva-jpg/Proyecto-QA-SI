import { prisma } from "./db";
import { PASOS_TESI, etiquetaPaso } from "./tesi";

/** Sugerencias para el campo Funcionalidad: los pasos de TESI y las ya usadas en el proyecto. */
export async function funcionalidadesSugeridas(proyectoId: number) {
  const usadas = await prisma.observacion.findMany({ where: { proyectoId, funcionalidad: { not: null } }, select: { funcionalidad: true }, distinct: ["funcionalidad"] });
  return [...new Set([...PASOS_TESI.map((p) => etiquetaPaso(p.clave)), ...usadas.map((u) => u.funcionalidad!)])];
}

/** Casos marcados como Falló que todavía no tienen un reporte vinculado. */
export const casosFallidosSinReporte = (proyectoId: number) =>
  prisma.caso.findMany({ where: { proyectoId, estadoQA: "Falló", observaciones: { none: {} } }, orderBy: { id: "asc" } });
