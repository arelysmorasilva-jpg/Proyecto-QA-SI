import Link from "next/link";
import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { etiquetaPaso } from "@/lib/tesi";
import { funcionalidadesSugeridas } from "@/lib/reportes";
import { FormReporte } from "../../casos/FormReporte";

type Props = { searchParams: Promise<{ p?: string; caso?: string }> };

export default async function NuevoReporte({ searchParams }: Props) {
  const sp = await searchParams;
  const proyecto = await proyectoActual(sp.p);
  if (!proyecto) return <div className="card vacio"><h2>Todavía no hay proyectos cargados</h2></div>;
  const [casos, funcionalidades] = await Promise.all([
    prisma.caso.findMany({ where: { proyectoId: proyecto.id }, select: { id: true, codigo: true, titulo: true, paso: true, estadoQA: true }, orderBy: { id: "asc" } }),
    funcionalidadesSugeridas(proyecto.id),
  ]);
  const elegido = casos.find((c) => c.id === Number(sp.caso));
  const ultima = elegido ? await prisma.ejecucion.findFirst({ where: { casoId: elegido.id }, orderBy: { fecha: "desc" } }) : null;

  return (
    <>
      <div className="cab">
        <div>
          <h1>Nuevo reporte QA</h1>
          <p>{proyecto.nombre} · bug, mejora o requerimiento, con su card en Trello</p>
        </div>
        <Link className="btn" href="/observaciones">Volver a Reporte QA</Link>
      </div>
      <section className="card pad" style={{ maxWidth: 880, padding: 20 }}>
        <FormReporte
          key={elegido?.id ?? "manual"}
          proyectoId={proyecto.id}
          casos={casos}
          casoInicial={elegido?.id}
          funcionalidades={funcionalidades}
          funcionalidadSugerida={elegido?.paso ? etiquetaPaso(elegido.paso) : ""}
          sugerencia={ultima?.resultado ?? ""}
        />
      </section>
    </>
  );
}
