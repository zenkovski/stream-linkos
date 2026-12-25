import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, adminToken, checkAdmin, same } from "@/lib/admin";
import { clientIp, limiter, placeOf } from "@/lib/limits";

const guesses = limiter(10, 900_000); // wrong passwords from one place in 15 minutes
const PUBLIC_WRITE = /^\/api\/(kick\/webhook|requests|ideas|visit|channels\/[^/]+\/(boar-vote|streamer)|links\/[^/]+\/(vote|seen|queue))\/?$/;

/** Everybody can look and vote. The "seen" and "queue" routes check the streamer cookie themselves. Only the admin can change things. Log in at /admin. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const password = process.env.ADMIN_PASSWORD;

  if (pathname === "/admin") {
    const proto = req.headers.get("x-forwarded-proto") ?? "http";
    const home = NextResponse.redirect(`${proto}://${req.headers.get("host")}/sprava`, 303);
    if (!password) return home;
    if (req.headers.has("authorization") && guesses(placeOf(clientIp(req)))) return new NextResponse("Moc pokusů. Zkus to za 15 minut.", { status: 429 });
    const given = Buffer.from((req.headers.get("authorization") ?? "").replace(/^Basic /, ""), "base64").toString();
    if (!same(given.slice(given.indexOf(":") + 1), password))
      return new NextResponse("Přihlas se.", { status: 401, headers: { "www-authenticate": 'Basic realm="Stream Linkos", charset="UTF-8"' } });
    home.cookies.set(ADMIN_COOKIE, adminToken(password), {
      httpOnly: true,
      sameSite: "strict",
      secure: req.headers.get("x-forwarded-proto") === "https",
      maxAge: 30 * 86_400,
      path: "/",
    });
    return home;
  }

  if (req.method === "GET" || req.method === "HEAD") return NextResponse.next();
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== host) return new NextResponse(null, { status: 403 });
  if (PUBLIC_WRITE.test(pathname) || checkAdmin(host, req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.json({ error: "Tohle může jen správce." }, { status: 403 });
}

export const config = { matcher: ["/admin", "/api/:path*"] };
