// Carga el proyecto inicial y el usuario de QA a partir de .env.
// Uso: npm run seed
import { prisma } from "@/lib/db";

async function main() {
  const e = process.env;
  const nombre = e.PROYECTO_NOMBRE || "Permiso de Construcción";
  const datos = {
    prefijoTramite: e.PROYECTO_PREFIJO_TRAMITE || "PCO",
    trelloBoard: e.PROYECTO_TRELLO_BOARD || null,
    trelloListaQA: e.PROYECTO_TRELLO_LISTA_QA || "Observaciones QA",
    driveCarpeta: e.PROYECTO_DRIVE_CARPETA_EVIDENCIAS || null,
    ambienteQA: e.PROYECTO_AMBIENTE_QA || null,
    planillaUrl: e.PROYECTO_PLANILLA_URL || null,
  };
  const p = await prisma.proyecto.upsert({ where: { nombre }, create: { nombre, ...datos }, update: datos });
  if (e.QA_USUARIO_DEFAULT) {
    await prisma.usuario.upsert({ where: { nombre: e.QA_USUARIO_DEFAULT }, create: { nombre: e.QA_USUARIO_DEFAULT }, update: {} });
  }
  console.log(`Proyecto listo: ${p.nombre} (id ${p.id}).`);
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
