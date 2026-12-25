import { cookies } from "next/headers";
import { ADMIN_COOKIE, checkAdmin } from "@/lib/admin";
import { clientIp, limiter, placeOf, readText } from "@/lib/limits";
import { continueVisit, isBot, knownPage, startVisit } from "@/lib/site-stats";

const tooMany = limiter(120, 60_000);
const tooManyNew = limiter(3000, 3_600_000); // all places together

/** Counts visits for the admin. The visits of the admin and of robots do not count. */
export async function POST(req: Request) {
  const nothing = Response.json({});
  const ua = req.headers.get("user-agent") ?? "";
  const place = placeOf(clientIp(req));
  if (isBot(ua) || tooMany(place) || checkAdmin(req.headers.get("host") ?? "", (await cookies()).get(ADMIN_COOKIE)?.value)) return nothing;
  let body: { id?: unknown; page?: unknown; from?: unknown; view?: unknown; seconds?: unknown };
  try {
    body = JSON.parse((await readText(req, 1000)) ?? "") ?? {};
  } catch {
    return nothing;
  }
  const page = await knownPage(body.page);
  if (!page) return nothing;
  if (typeof body.id === "string") {
    await continueVisit(body.id, page, body.view === true, Number(body.seconds));
    return nothing;
  }
  if (tooManyNew("all")) return nothing;
  return Response.json({ id: startVisit(page, body.from, place, ua, req.headers.get("cf-ipcountry")) });
}
