import { existsSync } from "node:fs";
import path from "node:path";

/** A picture in public/avatars/<slug>.png (jpg, webp) wins over the one from Kick. */
export function avatarFor(channel: { slug: string; avatarUrl: string | null }): string | null {
  const own = ["png", "jpg", "webp"]
    .map((e) => `/avatars/${channel.slug}.${e}`)
    .find((p) => existsSync(path.join(process.cwd(), "public", p)));
  return own ?? channel.avatarUrl;
}
