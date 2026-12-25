import { db } from "@/lib/db";
import { clientIp, limiter, placeOf } from "@/lib/limits";

const tooMany = limiter(5, 3_600_000);

/** Anybody can send an idea. Only the admin reads it, at /sprava. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (text.length < 5) return Response.json({ error: "Napiš prosím aspoň pár slov." }, { status: 400 });
  if (text.length > 1000) return Response.json({ error: "Je to moc dlouhé. Vejde se 1000 znaků." }, { status: 400 });
  if (tooMany(placeOf(clientIp(req))) || (await db.idea.count()) >= 500) return Response.json({ error: "Teď je nápadů moc. Zkus to později." }, { status: 429 });
  await db.idea.create({ data: { text } });
  return Response.json({ ok: true });
}
