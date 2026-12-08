import Link from "next/link";
import { prisma } from "@/lib/db";
import { proyectoActual } from "@/lib/proyecto";
import { claseSello, clasePrioridad, partirPasos } from "@/lib/estados";
import { PASOS_TESI, etiquetaPaso } from "@/lib/tesi";
import { IcoBuscar, IcoEditar, IcoMas } from "../Iconos";
import { FormResultado } from "./FormResultado";
import { FormReporte } from "./FormReporte";
import { funcionalidadesSugeridas } from "@/lib/reportes";

type Props = { searchParams: Promise<{ p?: string; estado?: string; q?: string; id?: string; paso?: string }> };

const FILTROS = ["Todos", "Pendiente", "Falló", "Revision", "Bloqueado", "Validado", "N/A"];

export default async function Casos({ searchParams }: Props) {
  const sp = await searchParams;
  const proyecto = await proyectoActual(sp.p);
  if (!proyecto) return <SinProyecto />;

  const estado = sp.estado && sp.estado !== "Todos" ? sp.estado : undefined;
  const q = sp.q?.trim() ?? "";
  const [casos, conteo] = await Promise.all([
    prisma.caso.findMany({
      where: {
        proyectoId: proyecto.id,
        ...(estado ? { estadoQA: estado } : {}),
        ...(sp.paso ? { paso: sp.paso === "ninguno" ? null : sp.paso } : {}),
        ...(q ? { OR: [{ codigo: { contains: q } }, { titulo: { contains: q } }] } : {}),
      },
      orderBy: { id: "asc" },
    }),
    prisma.caso.groupBy({ by: ["estadoQA"], where: { proyectoId: proyecto.id, ...(sp.paso ? { paso: sp.paso === "ninguno" ? null : sp.paso } : {}) }, _count: true }),
  ]);
  const cuenta = (f: string) => (f === "Todos" ? conteo.reduce((s, c) => s + c._count, 0) : conteo.find((c) => c.estadoQA === f)?._count ?? 0);

  const selId = Number(sp.id) || casos[0]?.id;
  const sel = selId
    ? await prisma.caso.findUnique({
        where: { id: selId },
        include: {
          ejecuciones: { orderBy: { fecha: "desc" }, take: 6, include: { evidencias: true } },
          observaciones: { include: { ticket: true }, orderBy: { numero: "desc" } },
        },
      })
    : null;

  const funcionalidades = sel ? await funcionalidadesSugeridas(proyecto.id) : [];

  const url = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ p: sp.p, estado: sp.estado, q: sp.q, paso: sp.paso, ...extra })) if (v) u.set(k, v);
    return `/casos?${u}`;
  };

  return (
    <>
      <div className="cab">
        <div>
          <h1>Casos de prueba</h1>
          <p>{proyecto.nombre} · {cuenta("Todos")} casos</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <form action="/casos" className="buscar" role="search">
            {sp.p && <input type="hidden" name="p" value={sp.p} />}
            {sp.estado && <input type="hidden" name="estado" value={sp.estado} />}
            {sp.paso && <input type="hidden" name="paso" value={sp.paso} />}
            <IcoBuscar />
            <input type="search" name="q" defaultValue={q} placeholder="Buscar por ID o título" aria-label="Buscar casos" />
          </form>
          <Link className="btn pri" href="/casos/nuevo"><IcoMas />Nuevo caso</Link>
        </div>
      </div>

      <div className="casos">
        <section className="card" aria-label="Lista de casos">
          <div className="card-cab">
            <nav className="seg" aria-label="Filtrar por estado">
              {FILTROS.map((f) => (
                <Link key={f} href={url({ estado: f === "Todos" ? undefined : f, id: undefined })} aria-current={(sp.estado ?? "Todos") === f}>
                  {f}<em>{cuenta(f)}</em>
                </Link>
              ))}
            </nav>
          </div>
          <nav className="pasos-filtro" aria-label="Filtrar por paso del trámite">
            <Link href={url({ paso: undefined, id: undefined })} aria-current={!sp.paso}>Todos los pasos</Link>
            {PASOS_TESI.map((p) => (
              <Link key={p.clave} href={url({ paso: p.clave, id: undefined })} aria-current={sp.paso === p.clave} title={etiquetaPaso(p.clave)}>
                {p.clave.startsWith("Paso") ? `${p.clave} · ${p.nombre}` : p.nombre}
              </Link>
            ))}
          </nav>
          <div className="tabla-cab"><span>ID</span><span>Caso</span><span>Prioridad</span><span>Estado QA</span></div>
          <div className="filas">
            {casos.length === 0 && <p className="vacio">Ningún caso coincide con el filtro. Probá con otro estado o buscá por ID.</p>}
            {casos.map((c) => (
              <Link key={c.id} className="fila" href={url({ id: String(c.id) })} aria-current={c.id === sel?.id}>
                <span className="id">{c.codigo}</span>
                <span className="t">{c.titulo}<small>{c.personeria} · {c.tipo}</small></span>
                <span className={clasePrioridad(c.prioridad)}>{c.prioridad}</span>
                <span><span className={claseSello(c.estadoQA)}>{c.estadoQA}</span></span>
              </Link>
            ))}
          </div>
        </section>

        {sel && (
          <section className="card det" aria-label="Detalle del caso">
            <div className="det-cab">
              <div className="meta">
                <span className="kv">{sel.codigo}</span>
                <span className={claseSello(sel.estadoQA) + " lg"}>{sel.estadoQA}</span>
                <Link className="btn sm" href={`/casos/${sel.id}/editar`} style={{ marginLeft: "auto" }}><IcoEditar />Editar</Link>
              </div>
              <h2>{sel.titulo}</h2>
              <dl className="dl">
                <dt>Paso</dt><dd>{etiquetaPaso(sel.paso)}</dd>
                <dt>Personería</dt><dd>{sel.personeria}</dd>
                <dt>Tipo</dt><dd>{sel.tipo}</dd>
                <dt>Prioridad</dt><dd><span className={clasePrioridad(sel.prioridad)}>{sel.prioridad}</span></dd>
                {sel.rol && <><dt>Rol</dt><dd>{sel.rol}</dd></>}
                {sel.precondiciones && <><dt>Precondiciones</dt><dd>{sel.precondiciones}</dd></>}
                {sel.datosPrueba && <><dt>Datos de prueba</dt><dd>{sel.datosPrueba}</dd></>}
              </dl>
            </div>

            {(sel.pasos || sel.esperado) && (
              <div className="det-sec">
                {sel.pasos && <><h3>Pasos</h3><ol className="pasos">{partirPasos(sel.pasos).map((p, i) => <li key={i}>{p}</li>)}</ol></>}
                {sel.esperado && <><h3>Resultado esperado</h3><div className="esperado">{sel.esperado}</div></>}
              </div>
            )}

            <div className="det-sec">
              <h3>Registrar ejecución</h3>
              <FormResultado key={`r${sel.id}`} casoId={sel.id} prefijo={proyecto.prefijoTramite} usuario={process.env.QA_USUARIO_DEFAULT ?? ""} />
            </div>

            <div className="det-sec">
              <h3>Reportar bug o propuesta de mejora</h3>
              {sel.observaciones.length === 0 && <span className="kv">Sin reportes vinculados. Lo que reportes acá se sigue desde <Link href="/observaciones">Reporte QA</Link>.</span>}
              {sel.observaciones.map((o) => (
                <div key={o.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Link href="/observaciones"><b>Reporte N° {o.numero}</b></Link><span className="kv">{o.tipoReporte}{o.funcionalidad ? ` · ${o.funcionalidad}` : ""}</span><span className={claseSello(o.estadoQA)}>{o.estadoQA}</span>
                  {o.ticket?.url && <a href={o.ticket.url} target="_blank">Trello {o.ticket.numero}</a>}
                </div>
              ))}
              <FormReporte key={`b${sel.id}-${sel.estadoQA}`} proyectoId={proyecto.id} caso={{ id: sel.id, codigo: sel.codigo, titulo: sel.titulo }}
                plegable abierto={sel.estadoQA === "Falló" && sel.observaciones.length === 0}
                funcionalidades={funcionalidades} funcionalidadSugerida={sel.paso ? etiquetaPaso(sel.paso) : ""}
                sugerencia={sel.ejecuciones[0]?.resultado ?? ""} />
            </div>

            {sel.ejecuciones.length > 0 && (
              <div className="det-sec">
                <h3>Historial</h3>
                <ul className="historial">
                  {sel.ejecuciones.map((e) => (
                    <li key={e.id}>
                      <span className={claseSello(e.estado)}>{e.estado}</span>
                      <span>
                        {e.ejecutor}{e.tramite ? ` · ${e.tramite}` : ""}
                        <span className="kv"> · {e.fecha.toLocaleDateString("es-AR")}</span>
                        {e.evidencias.map((ev) => (ev.url ? <a key={ev.id} href={ev.url} target="_blank"> · {ev.nombre}</a> : <span key={ev.id} className="kv"> · {ev.nombre}</span>))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function SinProyecto() {
  return (
    <div className="card vacio">
      <h2>Todavía no hay proyectos cargados</h2>
      <p>Completá el proyecto en <code>.env</code>, ejecutá <code>npm run seed</code> y después importá la planilla con <code>npm run importar -- importar/planilla.xlsx</code>.</p>
    </div>
  );
}
