import { cookies } from "next/headers";
import { isStreamerKey, streamerCookie } from "@/lib/streamer";

type Ctx = { params: Promise<{ slug: string }> };

/** The private link of the streamer. Remembers this browser and opens the channel. */
export async function GET(req: Request, { params }: Ctx) {
  const { slug } = await params;
  const key = new URL(req.url).searchParams.get("klic");
  if (!isStreamerKey(slug, key)) return new Response("Tenhle odkaz neplatí. Řekni si správci o nový.", { status: 403 });
  (await cookies()).set(streamerCookie(slug), key!, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.headers.get("x-forwarded-proto") === "https",
    maxAge: 31_536_000,
    path: "/",
  });
  return new Response(null, { status: 303, headers: { location: `/c/${encodeURIComponent(slug)}`, "referrer-policy": "no-referrer", "cache-control": "no-store" } });
}

/** This browser stops to be the streamer. */
export async function DELETE(_req: Request, { params }: Ctx) {
  (await cookies()).delete(streamerCookie((await params).slug));
  return Response.json({ ok: true });
}
