import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { same } from "./admin";
import { clientIp, limiter, placeOf } from "./limits";

export const VOTER_COOKIE = "ld_voter";

// Slows down people who clear cookies to vote again, and scripts that click all the time.
const newVoter = limiter(5, 3_600_000);
const votes = limiter(60, 60_000);

// The number is signed. Without that, a script could invent a new voter for each vote.
const g = globalThis as unknown as { voterKey?: string };
// Every visitor gets a signature, so the password of the admin alone must not be the key. Without Kick keys, a random key until the next start.
const secret = () => (process.env.KICK_CLIENT_SECRET ? `${process.env.KICK_CLIENT_SECRET}:${process.env.ADMIN_PASSWORD}` : (g.voterKey ??= randomBytes(32).toString("hex")));
const sign = (id: string) => createHmac("sha256", secret()).update(`voter:${id}`).digest("base64url");
export const makeVoterCookie = (id: string) => `${id}.${sign(id)}`;
export function parseVoterCookie(value: string | undefined): string | undefined {
  const [id, signature] = value?.split(".") ?? [];
  return id && signature && same(signature, sign(id)) ? id : undefined;
}

export const readVoter = async () => parseVoterCookie((await cookies()).get(VOTER_COOKIE)?.value);

/** The random number of this visitor. Makes a new one if needed. null = too many new visitors from one place. */
export async function getVoter(req: Request): Promise<string | null> {
  const place = placeOf(clientIp(req));
  if (votes(place)) return null;
  const old = await readVoter();
  if (!old && newVoter(place)) return null;
  const voter = old ?? crypto.randomUUID();
  (await cookies()).set(VOTER_COOKIE, makeVoterCookie(voter), {
    httpOnly: true,
    sameSite: "lax",
    secure: req.headers.get("x-forwarded-proto") === "https",
    maxAge: 31_536_000,
    path: "/",
  });
  return voter;
}

export const TOO_MANY = "Moc hlasů z jednoho místa. Zkus to později.";
