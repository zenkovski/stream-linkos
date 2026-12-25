import { db } from "@/lib/db";

/** Admin only (proxy.ts). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await db.idea.deleteMany({ where: { id: (await params).id } });
  return Response.json({ ok: true });
}
