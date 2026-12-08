import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { proximosIds } from "@/lib/estados";
import { ROLES_TESI } from "@/lib/tesi";
import { FormCaso } from "../FormCaso";

type Props = { searchParams: Promise<{ p?: string; creado?: string }> };

export default async function NuevoCaso({ searchParams }: Props) {
  const sp = await searchParams;
  const proyecto = await proyectoActual(sp.p);
  if (!proyecto) return <div className="card vacio"><h2>Todavía no hay proyectos cargados</h2><p>Ejecutá <code>npm run seed</code> para crear el proyecto.</p></div>;
  const casos = await prisma.caso.findMany({ where: { proyectoId: proyecto.id }, select: { codigo: true, rol: true } });
  const roles = [...new Set([...ROLES_TESI, ...casos.map((c) => c.rol).filter((r): r is string => Boolean(r))])].sort();

  return (
    <>
      <div className="cab">
        <div>
          <h1>Nuevo caso de prueba</h1>
          <p>{proyecto.nombre} · el caso se crea en estado Pendiente</p>
        </div>
      </div>
      {sp.creado && <p className="aviso" role="status" style={{ maxWidth: 880, marginTop: 0 }}>Caso {sp.creado} guardado. Podés cargar el siguiente.</p>}
      <FormCaso key={sp.creado ?? "nuevo"} proyectoId={proyecto.id} sugerencias={proximosIds(casos.map((c) => c.codigo))} roles={roles} />
    </>
  );
}
