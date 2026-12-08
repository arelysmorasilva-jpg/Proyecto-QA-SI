import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { claseSello } from "@/lib/estados";
import { cambiarEstadoObservacion } from "../acciones";

type Props = { searchParams: Promise<{ p?: string }> };

export default async function Observaciones({ searchParams }: Props) {
  const proyecto = await proyectoActual((await searchParams).p);
  if (!proyecto) return <p className="panel vacio">Todavía no hay proyectos cargados.</p>;
  const obs = await prisma.observacion.findMany({
    where: { proyectoId: proyecto.id },
    include: { ticket: true, caso: true },
    orderBy: { numero: "desc" },
  });
  const retest = obs.filter((o) => o.estadoQA === "Revision").length;

  return (
    <section className="panel">
      <div className="filtros">
        <h1>Observaciones · {proyecto.nombre}</h1>
        <span className="kv">{obs.length} en total, {retest} para retest</span>
      </div>
      {obs.length === 0 && <p className="vacio">Sin observaciones. Se crean desde un caso con “Reportar bug o propuesta de mejora”.</p>}
      {obs.length > 0 && (
        <div className="tw">
          <table>
            <thead><tr><th className="n">N°</th><th>Descripción</th><th>Tipo</th><th>Criticidad</th><th>Estado QA</th><th>Estado DEV</th><th>Trello</th><th>Retest</th></tr></thead>
            <tbody>
              {obs.map((o) => (
                <tr key={o.id}>
                  <td className="n">{o.numero}</td>
                  <td>{o.descripcion}{o.caso && <div className="kv">Caso {o.caso.codigo}</div>}</td>
                  <td>{o.tipoReporte}{o.causa && <div className="kv">{o.causa}</div>}</td>
                  <td>{o.criticidad}</td>
                  <td><span className={claseSello(o.estadoQA)}>{o.estadoQA}</span></td>
                  <td><span className={claseSello(o.estadoDev)}>{o.estadoDev}</span>{o.ticket?.listaActual && <div className="kv">{o.ticket.listaActual}</div>}</td>
                  <td>{o.ticket ? (o.ticket.url ? <a href={o.ticket.url} target="_blank">{o.ticket.numero}</a> : o.ticket.numero) : <span className="kv">Sin card</span>}</td>
                  <td>
                    {o.estadoQA === "Revision" && (
                      <div style={{ display: "flex", gap: 6 }}>
                        <form action={cambiarEstadoObservacion.bind(null, o.id, "Validado")}><button value="Validado">Validado</button></form>
                        <form action={cambiarEstadoObservacion.bind(null, o.id, "Falló")}><button value="Falló">Falló</button></form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
