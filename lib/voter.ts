import { cookies } from "next/headers";

export const VOTER_COOKIE = "ld_voter";

// Slows down people who clear cookies to vote again. Lost at restart, that is fine.
const tooManyVoters = limiter(5);

/** Makes a check that says true after `max` calls from one place in an hour. */
export function limiter(max: number) {
  const calls = new Map<string, number[]>();
  return (req: Request) => {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "?";
  const recent = (calls.get(ip) ?? []).filter((t) => t > Date.now() - 3_600_000);
  if (recent.length >= max) return true;
  if (calls.size > 10_000) calls.clear();
  calls.set(ip, [...recent, Date.now()]);
  return false;
  };
}

export const readVoter = async () => (await cookies()).get(VOTER_COOKIE)?.value;

/** The random number of this visitor. Makes a new one if needed. null = too many new visitors from one place. */
export async function getVoter(req: Request): Promise<string | null> {
  const old = await readVoter();
  if (!old && tooManyVoters(req)) return null;
  const voter = old ?? crypto.randomUUID();
  (await cookies()).set(VOTER_COOKIE, voter, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.headers.get("x-forwarded-proto") === "https",
    maxAge: 31_536_000,
    path: "/",
  });
  return voter;
}

export const TOO_MANY = "Moc hlasů z jednoho místa. Zkus to později.";
