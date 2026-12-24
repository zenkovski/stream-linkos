import { getCard } from "@/lib/cards";
import { db } from "@/lib/db";
import { events } from "@/lib/ingest";
import { isStreamer } from "@/lib/streamer";

/** Only the streamer's own browser can do this. Viewers keep their "seen" list in their browser. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const seen = (await req.json().catch(() => null))?.seen === true;
  const link = await db.link.findUnique({ where: { id }, include: { channel: { select: { slug: true } } } });
  if (!link) return Response.json({ error: "Tahle karta už tu není." }, { status: 404 });
  if (!(await isStreamer(link.channel.slug))) return Response.json({ error: "Tohle může jen streamer." }, { status: 403 });
  await db.link.update({ where: { id }, data: { seenByStreamerAt: seen ? new Date() : null } });
  const card = await getCard(id);
  events.emit(`card:${link.channel.slug}`, card);
  return Response.json(card);
}
