// Trae de Trello la lista donde está cada card y actualiza ESTADO DEV.
// Si la card llegó a una lista "Listo", la observación pasa a Revision para el retest de QA.
import { prisma } from "@/lib/db";
import { estadoDeCards, trelloConfigurado } from "@/lib/trello";
import { ESTADO_DEV_LISTO } from "@/config/trello";

export async function sincronizarTrello(): Promise<string> {
  if (!trelloConfigurado()) return "Sincronización omitida: faltan TRELLO_API_KEY y TRELLO_TOKEN en .env.";
  const proyectos = await prisma.proyecto.findMany({ where: { trelloBoard: { not: null } } });
  const ahora = new Date();
  let cambios = 0;
  let aRetest = 0;

  for (const p of proyectos) {
    const cards = await estadoDeCards(p.trelloBoard!);
    const porLink = new Map(cards.map((c) => [c.shortLink, c]));
    const tickets = await prisma.ticket.findMany({
      where: { shortLink: { not: null }, observacion: { proyectoId: p.id } },
      include: { observacion: true },
    });
    for (const t of tickets) {
      const c = porLink.get(t.shortLink!);
      if (!c) continue;
      const o = t.observacion;
      const pasaARetest = c.estadoDev === ESTADO_DEV_LISTO && o.estadoDev !== ESTADO_DEV_LISTO && o.estadoQA !== "Validado";
      if (c.lista !== t.listaActual || c.estadoDev !== o.estadoDev) {
        cambios++;
        await prisma.observacion.update({
          where: { id: o.id },
          data: {
            estadoDev: c.estadoDev,
            ...(pasaARetest ? { estadoQA: "Revision", fechaCorreccion: ahora } : {}),
          },
        });
        if (pasaARetest) aRetest++;
      }
      await prisma.ticket.update({ where: { id: t.id }, data: { listaActual: c.lista, url: c.url, sincronizado: ahora } });
    }
  }
  return `Trello sincronizado: ${cambios} cambios, ${aRetest} observaciones pasaron a Revision.`;
}
