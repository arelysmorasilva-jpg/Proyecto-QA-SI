import { ROLES_TESI } from "@/lib/tesi";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { FormCaso } from "../../FormCaso";

type Props = { params: Promise<{ id: string }> };

export default async function EditarCaso({ params }: Props) {
  const caso = await prisma.caso.findUnique({ where: { id: Number((await params).id) }, include: { proyecto: true } });
  if (!caso) notFound();
  const roles = await prisma.caso.findMany({ where: { proyectoId: caso.proyectoId, rol: { not: null } }, select: { rol: true }, distinct: ["rol"] });

  return (
    <>
      <div className="cab">
        <div>
          <h1>Editar {caso.codigo}</h1>
          <p>{caso.proyecto.nombre} · el estado y el historial de ejecuciones no cambian</p>
        </div>
      </div>
      <FormCaso proyectoId={caso.proyectoId} caso={caso} sugerencias={[]} roles={[...new Set([...ROLES_TESI, ...roles.map((r) => r.rol!)])].sort()} />
    </>
  );
}
