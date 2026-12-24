import { db } from "@/lib/db";
import { pauseChannel } from "@/lib/ingest";

/** Stops the chat of this channel. Saved cards stay. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const channel = await db.channel.findUnique({ where: { slug: (await params).slug } });
  if (!channel) return Response.json({ error: "Kanál neexistuje." }, { status: 404 });
  try {
    await pauseChannel(channel);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[channels]", e);
    return Response.json({ error: "Kick teď neodpovídá. Zkus to za chvíli." }, { status: 502 });
  }
}
