import { getCard } from "@/lib/cards";
import { db } from "@/lib/db";
import { events } from "@/lib/ingest";
import { getVoter, TOO_MANY } from "@/lib/voter";

/** value: 1 = like, -1 = dislike, 0 = take the vote back. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const value = (await req.json().catch(() => null))?.value;
  if (![1, -1, 0].includes(value)) return Response.json({ error: "Neplatný hlas." }, { status: 400 });
  const link = await db.link.findUnique({ where: { id }, include: { channel: { select: { slug: true } } } });
  if (link?.status !== "active") return Response.json({ error: "Tahle karta už tu není." }, { status: 404 });
  const voter = await getVoter(req);
  if (!voter) return Response.json({ error: TOO_MANY }, { status: 429 });

  const vote = { linkId: id, voterKey: `web:${voter}` };
  if (value === 0) await db.linkVote.deleteMany({ where: vote });
  else await db.linkVote.upsert({ where: { linkId_voterKey: vote }, create: { ...vote, value }, update: { value } });
  const card = await getCard(id);
  events.emit(`card:${link.channel.slug}`, card);
  return Response.json(card);
}
