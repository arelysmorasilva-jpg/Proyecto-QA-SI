"use client";
import { useActionState, useState } from "react";
import { reportarObservacion, type Resultado } from "../acciones";
import { CAUSAS, CRITICIDADES, TIPOS_REPORTE } from "@/lib/estados";
import { IcoTrello } from "../Iconos";

type CasoCorto = { id: number; codigo: string; titulo: string };

/**
 * Formulario de Reporte QA (bug, mejora o requerimiento).
 * Es el mismo en Casos de prueba (con el caso ya vinculado) y en Reporte QA (con el caso a elección).
 */
export function FormReporte({
  proyectoId, caso, casos, casoInicial, funcionalidades, funcionalidadSugerida = "", sugerencia = "", plegable = false, abierto = true,
}: {
  proyectoId: number;
  caso?: CasoCorto;
  casos?: CasoCorto[];
  casoInicial?: number;
  funcionalidades: string[];
  funcionalidadSugerida?: string;
  sugerencia?: string;
  plegable?: boolean;
  abierto?: boolean;
}) {
  const [ver, setVer] = useState(abierto);
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(reportarObservacion, null);
  const aviso = res && <p className={res.ok ? "aviso" : "aviso err"} role="status" style={{ margin: 0 }}>{res.mensaje}</p>;

  if (plegable && !ver) {
    return (
      <div style={{ display: "grid", gap: 10 }}>
        {aviso}
        <div><button type="button" className="btn" onClick={() => setVer(true)}>Reportar bug o propuesta de mejora</button></div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {aviso}
      {/* Tras crear el reporte el formulario se vacía para cargar el siguiente. */}
      <form key={res?.ok ? res.mensaje : "form"} action={accion} className="form-reporte">
        <input type="hidden" name="proyectoId" value={proyectoId} />
        {caso && <input type="hidden" name="casoId" value={caso.id} />}

        <div className="campo">
          <label htmlFor="funcionalidad">Funcionalidad</label>
          <input id="funcionalidad" name="funcionalidad" list="funcionalidades" required defaultValue={funcionalidadSugerida} placeholder="Ej.: Paso 1 · Participantes y Detalle, carga de apoderado" />
          <datalist id="funcionalidades">{funcionalidades.map((x) => <option key={x} value={x} />)}</datalist>
          <span className="kv" style={{ marginTop: 4 }}>La parte del trámite o del sistema afectada.</span>
        </div>

        <div className="dos">
          <div className="campo">
            <label htmlFor="tipoReporte">Tipo de reporte</label>
            <select id="tipoReporte" name="tipoReporte" defaultValue="Bug">{TIPOS_REPORTE.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="campo">
            <label htmlFor="criticidad">Criticidad</label>
            <select id="criticidad" name="criticidad" defaultValue="ALTA">{CRITICIDADES.map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}</select>
          </div>
        </div>

        <div className="dos">
          <div className="campo">
            <label htmlFor="causa">Causa</label>
            <select id="causa" name="causa">{CAUSAS.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="campo">
            <label htmlFor="casoId">Caso de prueba vinculado</label>
            {caso ? (
              <input id="casoId" value={`${caso.codigo} · ${caso.titulo}`} readOnly />
            ) : (
              <select id="casoId" name="casoId" defaultValue={casoInicial ?? ""}>
                <option value="">Sin caso vinculado</option>
                {casos?.map((c) => <option key={c.id} value={c.id}>{c.codigo} · {c.titulo.slice(0, 70)}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="campo">
          <label htmlFor="descripcion">Descripción</label>
          <textarea id="descripcion" name="descripcion" rows={5} required defaultValue={sugerencia}
            placeholder={"Qué pasa, dónde y cómo reproducirlo.\nResultado esperado y resultado obtenido."} />
        </div>

        <div className="dos">
          <div className="campo"><label htmlFor="linkEvidencia">Link de evidencia</label><input id="linkEvidencia" name="linkEvidencia" type="url" placeholder="https://drive.google.com/…" /></div>
          <div className="campo"><label htmlFor="obsQA">Observaciones QA</label><input id="obsQA" name="obsQA" placeholder="Opcional" /></div>
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
          {plegable && <button type="button" className="btn" onClick={() => setVer(false)}>Cancelar</button>}
          <button className="btn pri" type="submit" disabled={pendiente}><IcoTrello />{pendiente ? "Creando…" : "Crear reporte y card en Trello"}</button>
        </div>
      </form>
    </div>
  );
}
