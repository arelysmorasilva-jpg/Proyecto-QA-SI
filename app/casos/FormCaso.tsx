"use client";
import Link from "next/link";
import { useActionState } from "react";
import { guardarCaso, type EstadoForm } from "./accionesCaso";
import { PERSONERIAS, PRIORIDADES, TIPOS_CASO } from "@/lib/estados";
import { PASOS_TESI, etiquetaPaso } from "@/lib/tesi";

type Caso = {
  id?: number; codigo?: string; titulo?: string; personeria?: string; tipo?: string; rol?: string | null; paso?: string | null; prioridad?: string;
  precondiciones?: string | null; datosPrueba?: string | null; pasos?: string | null; esperado?: string | null;
};

export function FormCaso({ proyectoId, caso, sugerencias, roles }: { proyectoId: number; caso?: Caso; sugerencias: string[]; roles: string[] }) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarCaso, null);
  const e = estado?.errores ?? {};
  const editar = Boolean(caso?.id);
  // Después de un error se muestran los valores enviados; si no, los del caso.
  const v = (k: keyof Caso) => (estado?.valores?.[k] ?? (caso?.[k] as string | null | undefined) ?? undefined) || undefined;
  const err = (k: string) => (e[k] ? <span className="kv" style={{ color: "var(--err)", marginTop: 4 }} id={`${k}-err`}>{e[k]}</span> : null);
  const inv = (k: string) => (e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-err` } : {});

  return (
    <form key={estado?.valores ? JSON.stringify(estado.valores) : "inicial"} action={accion} className="card" style={{ maxWidth: 880 }}>
      <input type="hidden" name="proyectoId" value={proyectoId} />
      {editar && <input type="hidden" name="id" value={caso!.id} />}

      <div className="det-sec">
        <h2>Identificación</h2>
        <div className="dos">
          <div className="campo">
            <label htmlFor="codigo">ID del caso</label>
            <input id="codigo" name="codigo" list="ids" required defaultValue={v("codigo") ?? ""} placeholder={sugerencias[0] ?? "CO-01"} {...inv("codigo")} />
            <datalist id="ids">{sugerencias.map((s) => <option key={s} value={s} />)}</datalist>
            {err("codigo") ?? <span className="kv" style={{ marginTop: 4 }}>Elegí el próximo de una serie o escribí uno nuevo.</span>}
          </div>
          <div className="campo">
            <label htmlFor="prioridad">Prioridad</label>
            <select id="prioridad" name="prioridad" defaultValue={v("prioridad") ?? "Alta"} {...inv("prioridad")}>{PRIORIDADES.map((p) => <option key={p}>{p}</option>)}</select>
            {err("prioridad")}
          </div>
        </div>
        <div className="campo">
          <label htmlFor="titulo">Título</label>
          <input id="titulo" name="titulo" required defaultValue={v("titulo") ?? ""} placeholder="Qué se prueba, en una línea" {...inv("titulo")} />
          {err("titulo")}
        </div>
        <div className="dos">
          <div className="campo">
            <label htmlFor="personeria">Personería</label>
            <select id="personeria" name="personeria" defaultValue={v("personeria") ?? "Común"} {...inv("personeria")}>{PERSONERIAS.map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="campo">
            <label htmlFor="tipo">Tipo</label>
            <select id="tipo" name="tipo" defaultValue={v("tipo") ?? "Positivo"} {...inv("tipo")}>{TIPOS_CASO.map((p) => <option key={p}>{p}</option>)}</select>
            {err("tipo")}
          </div>
        </div>
        <div className="dos">
          <div className="campo">
            <label htmlFor="paso">Paso del trámite</label>
            <select id="paso" name="paso" defaultValue={v("paso") ?? ""}>
              <option value="">Sin paso asignado</option>
              {PASOS_TESI.map((p) => <option key={p.clave} value={p.clave}>{etiquetaPaso(p.clave)}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="rol">Rol que ejecuta o inicia</label>
            <input id="rol" name="rol" list="roles" defaultValue={v("rol") ?? ""} placeholder="Iniciador, Profesional, Backoffice…" />
            <datalist id="roles">{roles.map((r) => <option key={r} value={r} />)}</datalist>
          </div>
        </div>
      </div>

      <div className="det-sec">
        <h2>Preparación</h2>
        <div className="campo"><label htmlFor="precondiciones">Precondiciones</label><textarea id="precondiciones" name="precondiciones" defaultValue={v("precondiciones") ?? ""} placeholder="Usuario logueado, trámite en borrador…" /></div>
        <div className="campo"><label htmlFor="datosPrueba">Datos de prueba</label><textarea id="datosPrueba" name="datosPrueba" defaultValue={v("datosPrueba") ?? ""} placeholder="CUIT, matrícula, archivos…" /></div>
      </div>

      <div className="det-sec">
        <h2>Ejecución</h2>
        <div className="campo">
          <label htmlFor="pasos">Pasos</label>
          <textarea id="pasos" name="pasos" required rows={6} defaultValue={v("pasos") ?? ""} placeholder={"1. Ingresar a TESI\n2. Seleccionar Trámites\n3. …"} {...inv("pasos")} />
          {err("pasos") ?? <span className="kv" style={{ marginTop: 4 }}>Un paso por línea.</span>}
        </div>
        <div className="campo">
          <label htmlFor="esperado">Resultado esperado</label>
          <textarea id="esperado" name="esperado" required defaultValue={v("esperado") ?? ""} {...inv("esperado")} />
          {err("esperado")}
        </div>
      </div>

      <div className="det-sec" style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap", alignItems: "center" }}>
        {estado && !estado.ok && <span className="kv" style={{ color: "var(--err)", marginRight: "auto" }} role="alert">{estado.mensaje}</span>}
        <Link className="btn" href={editar ? `/casos?id=${caso!.id}` : "/casos"}>Cancelar</Link>
        {!editar && <button className="btn" type="submit" name="despues" value="otro" disabled={pendiente}>Guardar y cargar otro</button>}
        <button className="btn pri" type="submit" name="despues" value="ver" disabled={pendiente}>{pendiente ? "Guardando…" : editar ? "Guardar cambios" : "Guardar caso"}</button>
      </div>
    </form>
  );
}
