import { rm } from "node:fs/promises";
import path from "node:path";
import { getCard } from "@/lib/cards";
import { db } from "@/lib/db";
import { events } from "@/lib/ingest";
import { THUMB_DIR } from "@/lib/preview";

/** Admin only (proxy.ts). Hides the card for everybody and deletes our copy of its picture. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const link = await db.link.findUnique({ where: { id }, include: { channel: { select: { slug: true } } } });
  if (!link) return Response.json({ error: "Tahle karta už tu není." }, { status: 404 });
  // The row stays, so the same link does not come back when somebody sends it again.
  await db.link.update({ where: { id }, data: { status: "hidden", title: null, author: null, thumbUrl: null } });
  if (link.thumbUrl) await rm(path.join(THUMB_DIR, path.basename(link.thumbUrl)), { force: true });
  events.emit(`card:${link.channel.slug}`, await getCard(id));
  return Response.json({ ok: true });
}
