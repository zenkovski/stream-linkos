import { db } from "@/lib/db";
import { fetchChannel, hasKeys, parseSlug } from "@/lib/kick";
import { clientIp, limiter, placeOf } from "@/lib/limits";

const tooMany = limiter(5, 3_600_000);

/** Anybody can ask for a streamer. Nothing is collected until the admin says yes. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const slug = parseSlug(String(body?.slug ?? ""));
  if (!slug) return Response.json({ error: "Zadej název kanálu, třeba restt." }, { status: 400 });
  if (await db.channel.findUnique({ where: { slug } })) return Response.json({ error: "Tenhle kanál už tu je." }, { status: 409 });
  if (tooMany(placeOf(clientIp(req))) || (await db.channelRequest.count()) >= 200) return Response.json({ error: "Teď je návrhů moc. Zkus to později." }, { status: 429 });
  try {
    if (hasKeys() && !(await fetchChannel(slug))) return Response.json({ error: `Kanál „${slug}“ na Kicku není.` }, { status: 404 });
  } catch {
    return Response.json({ error: "Kick teď neodpovídá. Zkus to za chvíli." }, { status: 503 });
  }
  await db.channelRequest.upsert({ where: { slug }, create: { slug }, update: {} });
  return Response.json({ ok: true });
}
