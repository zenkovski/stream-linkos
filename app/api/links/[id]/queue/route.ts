import { cookies } from "next/headers";
import { ADMIN_COOKIE, checkAdmin } from "@/lib/admin";
import { getCard } from "@/lib/cards";
import { db } from "@/lib/db";
import { events } from "@/lib/ingest";
import { isStreamer } from "@/lib/streamer";

/** The streamer or the admin puts a card in the queue or takes it out. played = it is on the screen now. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const link = await db.link.findUnique({ where: { id }, include: { channel: { select: { slug: true } } } });
  if (link?.status !== "active") return Response.json({ error: "Tahle karta už tu není." }, { status: 404 });
  const streamer = await isStreamer(link.channel.slug);
  if (!streamer && !checkAdmin(req.headers.get("host") ?? "", (await cookies()).get(ADMIN_COOKIE)?.value)) return Response.json({ error: "Tohle může jen streamer." }, { status: 403 });
  await db.link.update({
    where: { id },
    data: { queuedAt: body?.queued === true ? (link.queuedAt ?? new Date()) : null, ...(streamer && body?.played === true && { seenByStreamerAt: new Date() }) },
  });
  const card = await getCard(id);
  events.emit(`card:${link.channel.slug}`, card);
  return Response.json(card);
}
