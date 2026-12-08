"use server";
// Alta y edición manual de casos de prueba.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { PRIORIDADES, TIPOS_CASO } from "@/lib/estados";
import { exportarEnSegundoPlano } from "@/lib/exportar";

export type EstadoForm = { ok: boolean; mensaje: string; errores?: Record<string, string>; valores?: Record<string, string> } | null;

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function guardarCaso(_: EstadoForm, f: FormData): Promise<EstadoForm> {
  const id = Number(f.get("id")) || null;
  const proyectoId = Number(f.get("proyectoId"));
  const datos = {
    codigo: t(f, "codigo").toUpperCase(),
    titulo: t(f, "titulo"),
    personeria: t(f, "personeria"),
    tipo: t(f, "tipo"),
    rol: t(f, "rol") || null,
    paso: t(f, "paso") || null,
    prioridad: t(f, "prioridad"),
    precondiciones: t(f, "precondiciones") || null,
    datosPrueba: t(f, "datosPrueba") || null,
    pasos: t(f, "pasos") || null,
    esperado: t(f, "esperado") || null,
  };

  const errores: Record<string, string> = {};
  if (!/^[A-Z]{2,4}(-[A-Z]{0,2}\d{1,3})+$/.test(datos.codigo)) errores.codigo = "Usá el formato de la planilla, por ejemplo CO-62 o PJ-S08.";
  if (!datos.titulo) errores.titulo = "Escribí el título del caso.";
  if (!datos.personeria) errores.personeria = "Elegí la personería.";
  if (!(TIPOS_CASO as readonly string[]).includes(datos.tipo)) errores.tipo = "Elegí Positivo, Negativo o Subsanación.";
  if (!(PRIORIDADES as readonly string[]).includes(datos.prioridad)) errores.prioridad = "Elegí Alta, Media o Baja.";
  if (!datos.pasos) errores.pasos = "Escribí al menos un paso.";
  if (!datos.esperado) errores.esperado = "Escribí el resultado esperado.";
  if (!errores.codigo) {
    const existe = await prisma.caso.findUnique({ where: { proyectoId_codigo: { proyectoId, codigo: datos.codigo } } });
    if (existe && existe.id !== id) errores.codigo = `Ya existe el caso ${datos.codigo}: “${existe.titulo}”.`;
  }
  if (Object.keys(errores).length) {
    // Se devuelven los valores para que el formulario no pierda lo escrito.
    const valores = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v ?? ""]));
    return { ok: false, mensaje: "Revisá los campos marcados.", errores, valores };
  }

  const caso = id
    ? await prisma.caso.update({ where: { id }, data: datos })
    : await prisma.caso.create({ data: { ...datos, proyectoId } });

  exportarEnSegundoPlano();
  revalidatePath("/", "layout");
  if (t(f, "despues") === "otro") redirect(`/casos/nuevo?creado=${encodeURIComponent(caso.codigo)}`);
  redirect(`/casos?id=${caso.id}`);
}
