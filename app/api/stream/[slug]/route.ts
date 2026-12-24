import { events, getStatus } from "@/lib/ingest";
import type { Card } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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
