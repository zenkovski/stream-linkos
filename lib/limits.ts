import { createHmac, randomBytes } from "node:crypto";

/** The proxy in front of the app writes the last address in this list, so a visitor cannot invent it. */
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "?";

/** One home gets a whole block of IPv6 addresses, so the block counts as one place. */
export function placeOf(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head.split(":").filter(Boolean);
  if (tail !== undefined) while (left.length < 4) left.push("0");
  return left.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, "")).join(":");
}

/** Says true when `key` came more than `max` times in `ms`. Lost at restart, that is fine. */
export function limiter(max: number, ms: number) {
  const calls = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    if (calls.size > 10_000) for (const [k, t] of calls) if (t[t.length - 1] < now - ms) calls.delete(k);
    if (calls.size > 50_000) calls.clear();
    const recent = (calls.get(key) ?? []).filter((t) => t > now - ms);
    if (recent.length >= max) return true;
    calls.set(key, [...recent, now]);
    return false;
  };
}

/** A new secret each day. After midnight nobody can connect two visits. */
const daily = { day: "", key: randomBytes(32), seen: new Set<string>() };
export function dailyVisitor(slug: string, place: string): { day: string; id: string; isNew: boolean } {
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
  if (daily.day !== day) Object.assign(daily, { day, key: randomBytes(32), seen: new Set<string>() });
  const id = createHmac("sha256", daily.key).update(`${slug}:${place}`).digest("base64url").slice(0, 16);
  const isNew = !daily.seen.has(id) && daily.seen.size < 200_000;
  if (isNew) daily.seen.add(id);
  return { day, id, isNew };
}

/** The body as text, or null when it is bigger than `max` bytes. */
export async function readText(req: Request, max: number): Promise<string | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  for (let r = await reader?.read(); r && !r.done; r = await reader!.read()) {
    size += r.value.length;
    if (size > max) {
      void reader!.cancel().catch(() => {});
      return null;
    }
    chunks.push(r.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
