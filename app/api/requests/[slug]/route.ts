import { db } from "@/lib/db";

/** Admin only (proxy.ts). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await db.channelRequest.deleteMany({ where: { slug: (await params).slug } });
  return Response.json({ ok: true });
}
