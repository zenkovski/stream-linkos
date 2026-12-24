import { db } from "@/lib/db";
import { ingest } from "@/lib/ingest";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const url = String(body?.url ?? "").trim();
  const username = String(body?.username ?? "").trim().slice(0, 50) || "ručně";
  const channel = await db.channel.findUnique({ where: { slug: String(body?.slug ?? "") } });
  if (!channel) return Response.json({ error: "Tenhle kanál tu není." }, { status: 404 });
  const added = await ingest(channel, username, url, false);
  if (!added) return Response.json({ error: "Tohle není odkaz, který můžu přidat." }, { status: 400 });
  return Response.json({ added }, { status: 201 });
}
