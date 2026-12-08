"use client";
import { useEffect, useState } from "react";
import { IcoLuna, IcoSol } from "./Iconos";

type Tema = "light" | "dark";

/** Alterna entre modo claro y oscuro y lo recuerda en este navegador. */
export function TemaBoton() {
  const [tema, setTema] = useState<Tema | null>(null);

  useEffect(() => {
    const actual = document.documentElement.dataset.theme as Tema | undefined;
    setTema(actual ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  }, []);

  const cambiar = () => {
    const nuevo: Tema = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try { localStorage.setItem("mesaqa-tema", nuevo); } catch {}
    setTema(nuevo);
  };

  const oscuro = tema === "dark";
  return (
    <button type="button" className="btn sm" onClick={cambiar} aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} title={oscuro ? "Modo claro" : "Modo oscuro"}>
      {oscuro ? <IcoSol /> : <IcoLuna />}
    </button>
  );
}
