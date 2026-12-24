import { events, getStatus } from "@/lib/ingest";
import { db } from "@/lib/db";
import { clientIp, placeOf } from "@/lib/limits";
import type { Card } from "@/lib/types";
import { enter } from "@/lib/visits";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const channel = await db.channel.findUnique({ where: { slug }, select: { id: true } });
  if (!channel) return new Response(null, { status: 404 });
  const leave = enter(slug, channel.id, placeOf(clientIp(req)));
  if (!leave) return new Response(null, { status: 429 });
  if (req.signal.aborted) {
    leave();
    return new Response(null);
  }
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const onCard = (card: Card) => send("card", card);
      const onStatus = () => send("status", getStatus(slug));
      const timer = setInterval(onStatus, 3000); // also keeps the connection open
      cleanup = () => {
        leave();
        clearInterval(timer);
        events.off(`card:${slug}`, onCard);
        events.off(`status:${slug}`, onStatus);
      };
      events.on(`card:${slug}`, onCard);
      events.on(`status:${slug}`, onStatus);
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
      onStatus();
    },
    cancel: () => cleanup(),
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
