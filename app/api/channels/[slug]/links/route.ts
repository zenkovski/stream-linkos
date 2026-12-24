import { loadFeed } from "@/lib/cards";
import { db } from "@/lib/db";
import { readVoter } from "@/lib/voter";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const channel = await db.channel.findUnique({ where: { slug: (await params).slug } });
  if (!channel) return Response.json({ error: "Kanál neexistuje." }, { status: 404 });
  return Response.json(await loadFeed(channel.id, await readVoter()));
}
