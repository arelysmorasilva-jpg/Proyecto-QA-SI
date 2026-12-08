import { prisma } from "@/lib/db";

/** Proyecto elegido con ?p=<id>, o el primero cargado. */
export async function proyectoActual(p?: string) {
  const id = Number(p);
  if (id) {
    const elegido = await prisma.proyecto.findUnique({ where: { id } });
    if (elegido) return elegido;
  }
  return prisma.proyecto.findFirst({ orderBy: { id: "asc" } });
}
