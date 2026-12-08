import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import Link from "next/link";
import { PASOS_TESI } from "@/lib/tesi";
import { IcoDashboard } from "../Iconos";
import { agrupar, porcentajes, pct, type Fila } from "@/lib/resumen";

type Props = { searchParams: Promise<{ p?: string }> };

const SEGMENTOS: { k: keyof Fila; color: string }[] = [
  { k: "Validado", color: "var(--ok)" },
  { k: "Falló", color: "var(--err)" },
  { k: "Bloqueado", color: "var(--warn)" },
  { k: "Revision", color: "var(--info)" },
  { k: "N/A", color: "var(--gray)" },
  { k: "Pendiente", color: "var(--line-strong)" },
];

export default async function Resumen({ searchParams }: Props) {
  const proyecto = await proyectoActual((await searchParams).p);
  if (!proyecto) return <div className="card vacio"><h2>Todavía no hay proyectos cargados</h2></div>;
  const casos = await prisma.caso.findMany({ where: { proyectoId: proyecto.id }, select: { estadoQA: true, paso: true, personeria: true, tipo: true, prioridad: true } });
  const abiertas = await prisma.observacion.groupBy({ by: ["criticidad"], where: { proyectoId: proyecto.id, estadoQA: { notIn: ["Validado", "N/A"] } }, _count: true });

  const [total] = agrupar(casos, () => "Total");
  if (!total) return <div className="card vacio"><h2>El proyecto no tiene casos</h2><p>Importá la planilla con <code>npm run importar</code> o cargalos desde Nuevo caso.</p></div>;
  const { ejecutado, aprobado } = porcentajes(total);
  const nAbiertas = abiertas.reduce((s, a) => s + a._count, 0);
  const orden = ["CRITICA", "ALTA", "MEDIA", "BAJA"];
  const porPaso = agrupar(casos, (c) => c.paso ?? "ninguno");
  const sinPaso = porPaso.find((f) => f.grupo === "ninguno")?.total ?? 0;
  // Verde si todo lo ejecutable está validado; rojo si hay fallos; en curso si arrancó.
  const estadoPaso = (f?: Fila) => {
    if (!f) return "";
    if (f["Falló"] > 0) return "f";
    const ejecutable = f.total - f["N/A"];
    if (ejecutable > 0 && f.Validado === ejecutable) return "ok";
    return f.total - f.Pendiente > 0 ? "prog" : "";
  };

  const bloque = (titulo: string, filas: Fila[]) => (
    <section className="card">
      <div className="card-cab"><h2>{titulo}</h2></div>
      <div className="pad">
        {filas.map((f) => (
          <div className="stk" key={f.grupo}>
            <span>{f.grupo}</span>
            <span className="bars">{SEGMENTOS.map((s) => <i key={s.k} title={`${s.k}: ${f[s.k]}`} style={{ width: `${((f[s.k] as number) / f.total) * 100}%`, background: s.color }} />)}</span>
            <span className="n">{f.total}</span>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <>
      <div className="cab">
        <div>
          <h1>Resumen</h1>
          <p>{proyecto.nombre} · aprobado = Validado / (Total − Pendiente − N/A), la misma fórmula de la planilla</p>
        </div>
        {process.env.DASHBOARD_URL && <a className="btn pri" href={process.env.DASHBOARD_URL} target="_blank" rel="noreferrer"><IcoDashboard />Abrir dashboard</a>}
      </div>
      <div className="kpis">
        <div className="card kpi"><span>Ejecutado</span><b>{pct(ejecutado)}</b><small>{total.total - total.Pendiente} de {total.total} casos</small><div className="barra"><i style={{ width: `${ejecutado * 100}%` }} /></div></div>
        <div className="card kpi"><span>Aprobado</span><b>{pct(aprobado)}</b><small>{total.Validado} validados sobre lo ejecutable</small><div className="barra"><i style={{ width: `${aprobado * 100}%`, background: "var(--ok)" }} /></div></div>
        <div className="card kpi"><span>Casos fallidos</span><b style={{ color: "var(--err)" }}>{total["Falló"]}</b><small>{total.Bloqueado} bloqueados · {total.Pendiente} pendientes</small></div>
        <div className="card kpi"><span>Observaciones abiertas</span><b>{nAbiertas}</b><small>{orden.filter((c) => abiertas.some((a) => a.criticidad === c)).map((c) => `${abiertas.find((a) => a.criticidad === c)!._count} ${c.toLowerCase()}`).join(" · ") || "Ninguna"}</small></div>
      </div>
      <section className="card" style={{ marginBottom: 16 }} aria-labelledby="avance-paso">
        <div className="card-cab"><h2 id="avance-paso">Avance por paso del trámite</h2>{sinPaso > 0 && <Link className="kv" href="/casos?paso=ninguno">{sinPaso} casos sin paso asignado</Link>}</div>
        <div className="stepper">
          {PASOS_TESI.map((p) => {
            const f = porPaso.find((x) => x.grupo === p.clave);
            return (
              <Link key={p.clave} href={`/casos?paso=${encodeURIComponent(p.clave)}`} className={`paso ${estadoPaso(f)}`} title={f ? `${f.Validado} validados de ${f.total}` : "Sin casos"}>
                <span className="c">{p.corto}</span>
                <span className="nom">{p.nombre}</span>
                <span className="cnt">{f ? <>{f.Validado}/{f.total}{f["Falló"] > 0 && <> · <b>{f["Falló"]} fallan</b></>}</> : "Sin casos"}</span>
              </Link>
            );
          })}
        </div>
      </section>
      <div className="grupos">
        {bloque("Por personería", agrupar(casos, (c) => c.personeria))}
        {bloque("Por tipo de caso", agrupar(casos, (c) => c.tipo))}
        {bloque("Por prioridad", agrupar(casos, (c) => c.prioridad))}
      </div>
      <div className="leg card" style={{ marginTop: 16 }}>{SEGMENTOS.map((s) => <span key={s.k}><i style={{ background: s.color }} />{s.k}</span>)}</div>
    </>
  );
}
