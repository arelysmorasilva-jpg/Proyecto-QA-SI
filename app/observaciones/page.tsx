import Link from "next/link";
import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { claseSello } from "@/lib/estados";
import { cambiarEstadoObservacion } from "../acciones";
import { casosFallidosSinReporte } from "@/lib/reportes";
import { IcoMas } from "../Iconos";

type Props = { searchParams: Promise<{ p?: string; ver?: string }> };

const VISTAS = [
  { k: "todas", label: "Todas" },
  { k: "retest", label: "Para retest" },
  { k: "abiertas", label: "Abiertas" },
  { k: "validadas", label: "Validadas" },
];

export default async function ReporteQA({ searchParams }: Props) {
  const sp = await searchParams;
  const proyecto = await proyectoActual(sp.p);
  if (!proyecto) return <div className="card vacio"><h2>Todavía no hay proyectos cargados</h2></div>;
  const todas = await prisma.observacion.findMany({
    where: { proyectoId: proyecto.id },
    include: { ticket: true, caso: true },
    orderBy: { numero: "desc" },
  });
  const filtro: Record<string, (o: (typeof todas)[number]) => boolean> = {
    todas: () => true,
    retest: (o) => o.estadoQA === "Revision",
    abiertas: (o) => !["Validado", "N/A"].includes(o.estadoQA),
    validadas: (o) => o.estadoQA === "Validado",
  };
  const ver = sp.ver && filtro[sp.ver] ? sp.ver : "todas";
  const obs = todas.filter(filtro[ver]);
  const sinReporte = await casosFallidosSinReporte(proyecto.id);

  return (
    <>
      <div className="cab">
        <div>
          <h1>Reporte QA</h1>
          <p>{proyecto.nombre} · bugs, mejoras y requerimientos con su card de Trello</p>
        </div>
        <Link className="btn pri" href="/observaciones/nuevo"><IcoMas />Nuevo reporte</Link>
      </div>
      {sinReporte.length > 0 && (
        <details className="card sin-reporte" open={sinReporte.length <= 3}>
          <summary className="card-cab">
            <h2>Casos fallidos sin reporte <em>{sinReporte.length}</em></h2>
            <span className="kv">Marcados como Falló en Casos de prueba · Reportalos para darles seguimiento</span>
          </summary>
          <ul>
            {sinReporte.map((c) => (
              <li key={c.id}>
                <Link href={`/casos?id=${c.id}`} className="kv">{c.codigo}</Link>
                <span className="t">{c.titulo}</span>
                <Link className="btn sm" href={`/observaciones/nuevo?caso=${c.id}`}>Reportar</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <section className="card">
        <div className="card-cab">
          <nav className="seg" aria-label="Filtrar reportes">
            {VISTAS.map((v) => (
              <Link key={v.k} href={`/observaciones?ver=${v.k}`} aria-current={ver === v.k}>{v.label}<em>{todas.filter(filtro[v.k]).length}</em></Link>
            ))}
          </nav>
          <span className="kv">El Estado DEV se actualiza desde Trello</span>
        </div>
        {obs.length === 0 ? (
          <p className="vacio">No hay reportes en esta vista. Creá uno con “Nuevo reporte” o desde un caso de prueba.</p>
        ) : (
          <div className="tw">
            <table>
              <thead><tr><th className="n">N°</th><th>Funcionalidad</th><th>Descripción</th><th>Tipo</th><th>Criticidad</th><th>Estado QA</th><th>Estado DEV</th><th className="n">Retests</th><th>Trello</th><th></th></tr></thead>
              <tbody>
                {obs.map((o) => (
                  <tr key={o.id}>
                    <td className="n"><b>{o.numero}</b></td>
                    <td className="func">{o.funcionalidad ?? <span className="kv">Sin cargar</span>}</td>
                    <td className="desc">{o.descripcion}{o.caso && <div className="kv" style={{ marginTop: 4 }}>Caso <Link href={`/casos?id=${o.caso.id}`}>{o.caso.codigo}</Link></div>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{o.tipoReporte}{o.causa && <div className="kv">{o.causa}</div>}</td>
                    <td><span className={`crit ${o.criticidad}`}>{o.criticidad.charAt(0) + o.criticidad.slice(1).toLowerCase()}</span></td>
                    <td><span className={claseSello(o.estadoQA)}>{o.estadoQA}</span></td>
                    <td><span className={claseSello(o.estadoDev)}>{o.estadoDev}</span>{o.ticket?.listaActual && <div className="kv" style={{ marginTop: 4 }}>{o.ticket.listaActual}</div>}</td>
                    <td className="n">{o.retests > 0 ? <><b>{o.retests}</b>{o.fechaUltimoRetest && <div className="kv">{o.fechaUltimoRetest.toLocaleDateString("es-AR")}</div>}</> : <span className="kv">—</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{o.ticket ? (o.ticket.url ? <a href={o.ticket.url} target="_blank">{o.ticket.numero}</a> : o.ticket.numero) : <span className="kv">Sin card</span>}</td>
                    <td>
                      {o.estadoQA === "Revision" && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <form action={cambiarEstadoObservacion.bind(null, o.id, "Validado")}><button className="btn sm">Validar</button></form>
                          <form action={cambiarEstadoObservacion.bind(null, o.id, "Falló")}><button className="btn sm">Sigue fallando</button></form>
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
    </>
  );
}
