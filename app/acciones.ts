"use server";
// Acciones que ejecuta QA desde la Mesa.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { ESTADOS_EJECUCION, CRITICIDADES, TIPOS_REPORTE, CAUSAS } from "@/lib/estados";
import { crearCard, plantillaCard, trelloConfigurado } from "@/lib/trello";
import { googleConfigurado, nombreEvidencia, subirEvidencia } from "@/lib/google";
import { exportarEnSegundoPlano } from "@/lib/exportar";
import { sincronizarTrello } from "@/lib/sync";

export type Resultado = { ok: boolean; mensaje: string };

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const ejecutor = (f: FormData) => texto(f, "ejecutor") || process.env.QA_USUARIO_DEFAULT || "QA";

/** Registra una ejecución del caso y, si hay captura, la sube a Drive con el nombre de la regla. */
export async function registrarResultado(_: Resultado | null, f: FormData): Promise<Resultado> {
  const casoId = Number(f.get("casoId"));
  const estado = texto(f, "estado");
  if (!(ESTADOS_EJECUCION as readonly string[]).includes(estado)) return { ok: false, mensaje: "Elegí un resultado: Validado, Falló, Bloqueado o N/A." };
  const caso = await prisma.caso.findUnique({ where: { id: casoId }, include: { proyecto: true } });
  if (!caso) return { ok: false, mensaje: "El caso ya no existe." };

  const tramite = texto(f, "tramite");
  const ej = await prisma.ejecucion.create({
    data: { casoId, estado, resultado: texto(f, "resultado") || null, tramite: tramite || null, ejecutor: ejecutor(f) },
  });
  await prisma.caso.update({ where: { id: casoId }, data: { estadoQA: estado } });

  let extra = "";
  const archivo = f.get("evidencia");
  if (archivo instanceof File && archivo.size > 0) {
    const nombre = nombreEvidencia(caso.codigo, tramite, texto(f, "detalle") || caso.codigo, archivo.name);
    let url: string | null = null;
    if (googleConfigurado() && caso.proyecto.driveCarpeta) {
      try {
        url = await subirEvidencia(caso.proyecto.driveCarpeta, nombre, archivo);
        extra = ` Evidencia subida a Drive como ${nombre}.`;
      } catch (e) {
        extra = ` La evidencia no se subió: ${e instanceof Error ? e.message : e}`;
      }
    } else {
      extra = ` Evidencia registrada como ${nombre}; falta configurar Google para subirla a Drive.`;
    }
    await prisma.evidencia.create({ data: { nombre, url, ejecucionId: ej.id } });
  }

  exportarEnSegundoPlano();
  revalidatePath("/", "layout");
  return { ok: true, mensaje: `${caso.codigo} marcado como ${estado}.${extra}` };
}

/** Crea la observación con el N° siguiente y su card en Trello, y guarda el link. */
export async function reportarObservacion(_: Resultado | null, f: FormData): Promise<Resultado> {
  const proyectoId = Number(f.get("proyectoId"));
  const casoId = f.get("casoId") ? Number(f.get("casoId")) : null;
  const funcionalidad = texto(f, "funcionalidad");
  const descripcion = texto(f, "descripcion");
  const tipoReporte = texto(f, "tipoReporte");
  const criticidad = texto(f, "criticidad");
  const causa = texto(f, "causa");
  if (!funcionalidad) return { ok: false, mensaje: "Escribí la funcionalidad afectada." };
  if (!descripcion) return { ok: false, mensaje: "Escribí la descripción del reporte." };
  if (!(TIPOS_REPORTE as readonly string[]).includes(tipoReporte)) return { ok: false, mensaje: "Elegí si es bug, mejora o requerimiento." };
  if (!(CRITICIDADES as readonly string[]).includes(criticidad)) return { ok: false, mensaje: "Elegí la criticidad." };
  if (causa && !(CAUSAS as readonly string[]).includes(causa)) return { ok: false, mensaje: "Elegí una causa de la lista." };

  const proyecto = await prisma.proyecto.findUnique({ where: { id: proyectoId } });
  if (!proyecto) return { ok: false, mensaje: "El proyecto ya no existe." };
  const caso = casoId ? await prisma.caso.findUnique({ where: { id: casoId } }) : null;

  const ultimo = await prisma.observacion.aggregate({ where: { proyectoId }, _max: { numero: true } });
  const numero = (ultimo._max.numero ?? 0) + 1;
  const obsQA = texto(f, "obsQA") || null;
  const linkEvidencia = texto(f, "linkEvidencia") || null;

  const obs = await prisma.observacion.create({
    data: { proyectoId, numero, funcionalidad, descripcion, tipoReporte, causa: causa || null, criticidad, estadoQA: "Falló", obsQA, linkEvidencia, casoId },
  });

  let mensaje = `Reporte N° ${numero} creado${caso ? ` y vinculado al caso ${caso.codigo}` : ""}.`;
  if (trelloConfigurado() && proyecto.trelloBoard) {
    try {
      const { titulo, descripcion: desc } = plantillaCard({
        numero, funcionalidad, tipoReporte, causa, criticidad, estadoDev: obs.estadoDev, descripcion, obsQA, linkEvidencia,
        proyecto: proyecto.nombre, casoCodigo: caso?.codigo,
      });
      const card = await crearCard(proyecto.trelloBoard, proyecto.trelloListaQA, titulo, desc);
      await prisma.ticket.create({
        data: { observacionId: obs.id, shortLink: card.shortLink, numero: `#${card.idShort}`, url: card.shortUrl, listaActual: proyecto.trelloListaQA, sincronizado: new Date() },
      });
      mensaje += ` Card #${card.idShort} creada en Trello, lista ${proyecto.trelloListaQA}.`;
    } catch (e) {
      mensaje += ` La card no se creó: ${e instanceof Error ? e.message : e}`;
    }
  } else {
    mensaje += " Sin card: falta configurar Trello en .env o el tablero del proyecto.";
  }

  exportarEnSegundoPlano();
  revalidatePath("/", "layout");
  return { ok: true, mensaje };
}

/** QA confirma el retest de una observación. */
export async function cambiarEstadoObservacion(id: number, estadoQA: string) {
  // Retest de QA (regla de Control_Estados_QA): suma 1 retest y guarda la fecha.
  const o = await prisma.observacion.findUnique({ where: { id } });
  if (!o) return;
  const esRetest = o.estadoQA === "Revision" && (estadoQA === "Validado" || estadoQA === "Falló");
  await prisma.observacion.update({
    where: { id },
    data: { estadoQA, ...(esRetest ? { retests: { increment: 1 }, fechaUltimoRetest: new Date() } : {}) },
  });
  exportarEnSegundoPlano();
  revalidatePath("/observaciones");
}

export async function sincronizarAhora(): Promise<Resultado> {
  try {
    const m = await sincronizarTrello();
    exportarEnSegundoPlano();
    revalidatePath("/", "layout");
    return { ok: true, mensaje: m };
  } catch (e) {
    return { ok: false, mensaje: e instanceof Error ? e.message : String(e) };
  }
}
