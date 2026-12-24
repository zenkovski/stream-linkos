import { addChannel } from "@/lib/ingest";
import { parseSlug } from "@/lib/kick";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const slug = parseSlug(String(body?.slug ?? ""));
  if (!slug) return Response.json({ error: "Zadej název kanálu, třeba restt." }, { status: 400 });
  try {
    const channel = await addChannel(slug);
    if (!channel) return Response.json({ error: `Kanál „${slug}“ na Kicku není.` }, { status: 404 });
    return Response.json({ id: channel.id, slug: channel.slug, active: channel.active });
  } catch (e) {
    console.error("[channels]", e);
    return Response.json({ error: "Kick chat teď nezapnul. Zkontroluj webhook v Kicku a zkus to znovu." }, { status: 503 });
  }
}
