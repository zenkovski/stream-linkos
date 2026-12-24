import { voteBoar } from "@/lib/boars";
import { db } from "@/lib/db";
import { getVoter, TOO_MANY } from "@/lib/voter";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const body = await req.json().catch(() => null);
  const channel = await db.channel.findUnique({ where: { slug: (await params).slug } });
  if (!channel) return Response.json({ error: "Kanál neexistuje." }, { status: 404 });
  const voter = await getVoter(req);
  if (!voter) return Response.json({ error: TOO_MANY }, { status: 429 });
  if (!(await voteBoar(channel.id, `web:${voter}`, String(body?.username ?? ""))))
    return Response.json({ error: "Tenhle člověk v chatu nepsal." }, { status: 404 });
  return Response.json({ ok: true });
}
