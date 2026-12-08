import Link from "next/link";
import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { claseSello } from "@/lib/estados";
import { FormResultado } from "./FormResultado";
import { FormReporte } from "./FormReporte";

type Props = { searchParams: Promise<{ p?: string; estado?: string; q?: string; id?: string }> };

const FILTROS = ["Todos", "Pendiente", "Falló", "Revision", "Bloqueado", "Validado"];

export default async function Casos({ searchParams }: Props) {
  const sp = await searchParams;
  const proyecto = await proyectoActual(sp.p);
  if (!proyecto) return <SinProyecto />;

  const estado = sp.estado && sp.estado !== "Todos" ? sp.estado : undefined;
  const q = sp.q?.trim() ?? "";
  const casos = await prisma.caso.findMany({
    where: {
      proyectoId: proyecto.id,
      ...(estado ? { estadoQA: estado } : {}),
      ...(q ? { OR: [{ codigo: { contains: q } }, { titulo: { contains: q } }] } : {}),
    },
    orderBy: { id: "asc" },
  });
  const total = await prisma.caso.count({ where: { proyectoId: proyecto.id } });
  const selId = Number(sp.id) || casos[0]?.id;
  const sel = selId
    ? await prisma.caso.findUnique({
        where: { id: selId },
        include: { ejecuciones: { orderBy: { fecha: "desc" }, take: 5, include: { evidencias: true } } },
      })
    : null;

  const url = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const v = { p: sp.p, estado: sp.estado, q: sp.q, ...extra };
    for (const [k, val] of Object.entries(v)) if (val) u.set(k, val);
    return `/casos?${u}`;
  };

  return (
    <div className="casos">
      <section className="panel lista" aria-label="Casos">
        <div className="filtros">
          <h1 style={{ marginRight: "auto" }}>{proyecto.nombre} <span className="kv">{total} casos</span></h1>
          <form action="/casos" style={{ flexBasis: "100%" }}>
            {sp.p && <input type="hidden" name="p" value={sp.p} />}
            {sp.estado && <input type="hidden" name="estado" value={sp.estado} />}
            <input type="search" name="q" defaultValue={q} placeholder="Buscar por ID o título" aria-label="Buscar casos" />
          </form>
          {FILTROS.map((f) => (
            <Link key={f} className="chip" href={url({ estado: f === "Todos" ? undefined : f, id: undefined })} aria-current={(sp.estado ?? "Todos") === f}>{f}</Link>
          ))}
        </div>
        {casos.length === 0 && <p className="vacio">Ningún caso coincide. Probá con otro estado o buscá por ID.</p>}
        {casos.map((c) => (
          <Link key={c.id} className="fila" href={url({ id: String(c.id) })} aria-current={c.id === sel?.id}>
            <b>{c.codigo}</b>
            <span>{c.titulo}<small>{c.personeria} · {c.tipo} · {c.prioridad}</small></span>
            <span className={claseSello(c.estadoQA)}>{c.estadoQA}</span>
          </Link>
        ))}
      </section>

      {sel && (
        <section className="panel det" aria-label="Detalle del caso">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
            <div>
              <div className="kv">{sel.codigo} · {sel.personeria} · {sel.tipo} · prioridad {sel.prioridad}{sel.rol ? ` · ${sel.rol}` : ""}</div>
              <h2>{sel.titulo}</h2>
            </div>
            <span className={claseSello(sel.estadoQA) + " big"}>{sel.estadoQA}</span>
          </div>
          {sel.precondiciones && <div className="kv"><b>Precondiciones:</b> {sel.precondiciones}</div>}
          {sel.pasos && <div className="exp">{sel.pasos}</div>}
          {sel.esperado && <div className="exp"><b>Esperado:</b> {sel.esperado}</div>}
          <FormResultado key={`r${sel.id}`} casoId={sel.id} prefijo={proyecto.prefijoTramite} usuario={process.env.QA_USUARIO_DEFAULT ?? ""} />
          <FormReporte key={`b${sel.id}`} proyectoId={proyecto.id} casoId={sel.id} abierto={sel.estadoQA === "Falló"}
            sugerencia={sel.ejecuciones[0]?.resultado ?? ""} />
          {sel.ejecuciones.length > 0 && (
            <div>
              <h3>Últimas ejecuciones</h3>
              <ul style={{ paddingLeft: 18, margin: "6px 0 0", fontSize: 14 }}>
                {sel.ejecuciones.map((e) => (
                  <li key={e.id}>
                    {e.fecha.toLocaleDateString("es-AR")} · {e.estado} · {e.ejecutor}{e.tramite ? ` · ${e.tramite}` : ""}
                    {e.evidencias.map((ev) => ev.url ? <> · <a key={ev.id} href={ev.url} target="_blank">{ev.nombre}</a></> : <span key={ev.id}> · {ev.nombre}</span>)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function SinProyecto() {
  return (
    <div className="panel vacio">
      <h1>Todavía no hay proyectos cargados</h1>
      <p>Completá el proyecto en <code>.env</code> y ejecutá <code>npm run seed</code>, después importá la planilla con <code>npm run importar -- importar/planilla.xlsx</code>.</p>
    </div>
  );
}
