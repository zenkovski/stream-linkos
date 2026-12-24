import { forgetPerson } from "@/lib/boars";
import { db } from "@/lib/db";

/** Deletes one person's data and stops to track them. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string; user: string }> }) {
  const { slug, user } = await params;
  const channel = await db.channel.findUnique({ where: { slug } });
  if (!channel) return Response.json({ error: "Kanál neexistuje." }, { status: 404 });
  await forgetPerson(channel.id, user, true);
  return Response.json({ ok: true });
}
