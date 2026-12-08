// Reescribe la hoja QA_TESI_Datos que leen el dashboard de métricas y Looker Studio.
// Pestañas fijas: Proyectos, Casos, Ejecuciones, Observaciones (crealas una vez en la hoja).
// La pestaña Observaciones es el Reporte QA: el dashboard toma de ahí Estado QA y Estado DEV.
import { prisma } from "@/lib/db";
import { escribirPestana, googleConfigurado } from "@/lib/google";

const fecha = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

type Celda = string | number | null;
export type Pestana = "Proyectos" | "Casos" | "Ejecuciones" | "Observaciones";

/** Las cuatro pestañas de QA_TESI_Datos, con el encabezado en la primera fila. */
export async function tablasDatos(): Promise<Record<Pestana, Celda[][]>> {
  const [proyectos, casos, ejecuciones, observaciones] = await Promise.all([
    prisma.proyecto.findMany(),
    prisma.caso.findMany({ include: { proyecto: true } }),
    prisma.ejecucion.findMany({ include: { caso: { include: { proyecto: true } } } }),
    prisma.observacion.findMany({ include: { proyecto: true, ticket: true, caso: true }, orderBy: [{ proyectoId: "asc" }, { numero: "asc" }] }),
  ]);
  return {
    Proyectos: [
      ["Proyecto", "Tablero Trello", "Lista QA", "Ambiente QA"],
      ...proyectos.map((p) => [p.nombre, p.trelloBoard ?? "", p.trelloListaQA, p.ambienteQA ?? ""]),
    ],
    Casos: [
      ["Proyecto", "ID", "Personería", "Tipo", "Rol", "Prioridad", "Título", "Estado QA", "Actualizado"],
      ...casos.map((c) => [c.proyecto.nombre, c.codigo, c.personeria, c.tipo, c.rol ?? "", c.prioridad, c.titulo, c.estadoQA, fecha(c.actualizado)]),
    ],
    Ejecuciones: [
      ["Proyecto", "ID caso", "Estado", "Trámite", "Ejecutado por", "Fecha"],
      ...ejecuciones.map((e) => [e.caso.proyecto.nombre, e.caso.codigo, e.estado, e.tramite ?? "", e.ejecutor, fecha(e.fecha)]),
    ],
    Observaciones: [
      ["Proyecto", "N°", "Funcionalidad", "Tipo de reporte", "Causa", "Criticidad", "Estado QA", "Estado DEV", "Fecha de reporte", "Fecha de corrección", "Retests", "Ticket Trello", "Lista Trello", "Caso", "Descripción"],
      ...observaciones.map((o) => [
        o.proyecto.nombre, o.numero, o.funcionalidad ?? "", o.tipoReporte, o.causa ?? "", o.criticidad, o.estadoQA, o.estadoDev,
        fecha(o.fechaReporte), fecha(o.fechaCorreccion), o.retests, o.ticket?.numero ?? "", o.ticket?.listaActual ?? "", o.caso?.codigo ?? "", o.descripcion,
      ]),
    ],
  };
}

export async function exportarDatos(): Promise<string> {
  const sheet = process.env.QA_TESI_DATOS_SHEET_ID;
  if (!sheet || !googleConfigurado()) return "Exportación omitida: falta QA_TESI_DATOS_SHEET_ID o la cuenta de Google en .env.";
  const t = await tablasDatos();
  for (const [pestana, filas] of Object.entries(t)) await escribirPestana(sheet, pestana, filas);
  return `QA_TESI_Datos actualizada: ${t.Casos.length - 1} casos, ${t.Observaciones.length - 1} observaciones.`;
}

/** Para llamar después de cada cambio sin frenar la pantalla. */
export function exportarEnSegundoPlano() {
  exportarDatos().catch((e) => console.error("[exportar]", e instanceof Error ? e.message : e));
}
