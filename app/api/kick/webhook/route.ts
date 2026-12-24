import { receiveChat, receiveStream } from "@/lib/ingest";
import { isFromKick, parseChatEvent, parseStreamEvent } from "@/lib/kick";

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 100_000) return new Response(null, { status: 413 });
  const body = await req.text();
  try {
    if (!(await isFromKick(req.headers, body))) return new Response(null, { status: 401 });
    const message = parseChatEvent(req.headers, body);
    if (message) await receiveChat(req.headers.get("kick-event-message-id")!, message);
    const stream = parseStreamEvent(req.headers, body);
    if (stream) await receiveStream(stream);
    return new Response(null, { status: 200 });
  } catch (e) {
    console.error("[webhook]", e);
    return new Response(null, { status: 500 });
  }
}
