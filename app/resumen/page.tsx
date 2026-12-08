import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { agrupar, porcentajes, pct, type Fila } from "@/lib/resumen";

type Props = { searchParams: Promise<{ p?: string }> };

const SEGMENTOS: { k: keyof Fila; color: string }[] = [
  { k: "Validado", color: "var(--grn)" },
  { k: "Falló", color: "var(--red)" },
  { k: "Bloqueado", color: "var(--och)" },
  { k: "Revision", color: "var(--ind)" },
  { k: "N/A", color: "var(--mute)" },
  { k: "Pendiente", color: "var(--line)" },
];

export default async function Resumen({ searchParams }: Props) {
  const proyecto = await proyectoActual((await searchParams).p);
  if (!proyecto) return <p className="panel vacio">Todavía no hay proyectos cargados.</p>;
  const casos = await prisma.caso.findMany({ where: { proyectoId: proyecto.id }, select: { estadoQA: true, personeria: true, tipo: true, prioridad: true } });
  const abiertas = await prisma.observacion.groupBy({ by: ["criticidad"], where: { proyectoId: proyecto.id, estadoDev: { not: "Validado" }, estadoQA: { notIn: ["Validado", "N/A"] } }, _count: true });

  const [total] = agrupar(casos, () => "Total");
  if (!total) return <p className="panel vacio">El proyecto no tiene casos. Importá la planilla con <code>npm run importar</code>.</p>;
  const { ejecutado, aprobado } = porcentajes(total);
  const nAbiertas = abiertas.reduce((s, a) => s + a._count, 0);

  const bloque = (titulo: string, filas: Fila[]) => (
    <div className="grupo">
      <h3 style={{ marginBottom: 10 }}>{titulo}</h3>
      {filas.map((f) => (
        <div className="stk" key={f.grupo}>
          <span>{f.grupo}</span>
          <span className="bars">{SEGMENTOS.map((s) => <i key={s.k} title={`${s.k}: ${f[s.k]}`} style={{ width: `${((f[s.k] as number) / f.total) * 100}%`, background: s.color }} />)}</span>
          <span className="n">{f.total}</span>
        </div>
      ))}
    </div>
  );

  return (
    <section className="panel">
      <div className="filtros"><h1>Resumen · {proyecto.nombre}</h1></div>
      <div className="kpis">
        <div className="kpi"><b>{pct(ejecutado)}</b><span>ejecutado ({total.total - total.Pendiente} de {total.total})</span></div>
        <div className="kpi" style={{ ["--c" as string]: "var(--grn)" }}><b>{pct(aprobado)}</b><span>aprobado sobre lo ejecutable</span></div>
        <div className="kpi" style={{ ["--c" as string]: "var(--red)" }}><b>{total["Falló"]}</b><span>casos fallidos</span></div>
        <div className="kpi" style={{ ["--c" as string]: "var(--ind)" }}><b>{nAbiertas}</b><span>observaciones abiertas{abiertas.length ? `: ${abiertas.map((a) => `${a._count} ${a.criticidad.toLowerCase()}`).join(", ")}` : ""}</span></div>
      </div>
      {bloque("Por personería", agrupar(casos, (c) => c.personeria))}
      {bloque("Por tipo de caso", agrupar(casos, (c) => c.tipo))}
      {bloque("Por prioridad", agrupar(casos, (c) => c.prioridad))}
      <div className="grupo">
        <div className="leg">{SEGMENTOS.map((s) => <span key={s.k}><i style={{ background: s.color }} />{s.k}</span>)}</div>
        <p className="kv">Aprobado = Validado / (Total − Pendiente − N/A), la misma fórmula de la hoja Resumen.</p>
      </div>
    </section>
  );
}
