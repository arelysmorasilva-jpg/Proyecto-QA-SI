// Reescribe la hoja QA_TESI_Datos que lee Looker Studio.
// Pestañas fijas: Proyectos, Casos, Ejecuciones, Observaciones (crealas una vez en la hoja).
import { prisma } from "@/lib/db";
import { escribirPestana, googleConfigurado } from "@/lib/google";

const fecha = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

export async function exportarDatos(): Promise<string> {
  const sheet = process.env.QA_TESI_DATOS_SHEET_ID;
  if (!sheet || !googleConfigurado()) return "Exportación omitida: falta QA_TESI_DATOS_SHEET_ID o la cuenta de Google en .env.";

  const [proyectos, casos, ejecuciones, observaciones] = await Promise.all([
    prisma.proyecto.findMany(),
    prisma.caso.findMany({ include: { proyecto: true } }),
    prisma.ejecucion.findMany({ include: { caso: { include: { proyecto: true } } } }),
    prisma.observacion.findMany({ include: { proyecto: true, ticket: true, caso: true } }),
  ]);

  await escribirPestana(sheet, "Proyectos", [
    ["Proyecto", "Tablero Trello", "Lista QA", "Ambiente QA"],
    ...proyectos.map((p) => [p.nombre, p.trelloBoard ?? "", p.trelloListaQA, p.ambienteQA ?? ""]),
  ]);
  await escribirPestana(sheet, "Casos", [
    ["Proyecto", "ID", "Personería", "Tipo", "Rol", "Prioridad", "Título", "Estado QA", "Actualizado"],
    ...casos.map((c) => [c.proyecto.nombre, c.codigo, c.personeria, c.tipo, c.rol ?? "", c.prioridad, c.titulo, c.estadoQA, fecha(c.actualizado)]),
  ]);
  await escribirPestana(sheet, "Ejecuciones", [
    ["Proyecto", "ID caso", "Estado", "Trámite", "Ejecutado por", "Fecha"],
    ...ejecuciones.map((e) => [e.caso.proyecto.nombre, e.caso.codigo, e.estado, e.tramite ?? "", e.ejecutor, fecha(e.fecha)]),
  ]);
  await escribirPestana(sheet, "Observaciones", [
    ["Proyecto", "N°", "Funcionalidad", "Tipo de reporte", "Causa", "Criticidad", "Estado QA", "Estado DEV", "Fecha de reporte", "Fecha de corrección", "Ticket Trello", "Lista Trello", "Caso", "Descripción"],
    ...observaciones.map((o) => [
      o.proyecto.nombre, o.numero, o.funcionalidad ?? "", o.tipoReporte, o.causa ?? "", o.criticidad, o.estadoQA, o.estadoDev,
      fecha(o.fechaReporte), fecha(o.fechaCorreccion), o.ticket?.numero ?? "", o.ticket?.listaActual ?? "", o.caso?.codigo ?? "", o.descripcion,
    ]),
  ]);
  return `QA_TESI_Datos actualizada: ${casos.length} casos, ${observaciones.length} observaciones.`;
}

/** Para llamar después de cada cambio sin frenar la pantalla. */
export function exportarEnSegundoPlano() {
  exportarDatos().catch((e) => console.error("[exportar]", e instanceof Error ? e.message : e));
}
