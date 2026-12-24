// The streamer has no account. A private link makes their browser "the streamer" of one channel.
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { same } from "./admin";

/** null = no secret is set, so the function is off. A new ADMIN_PASSWORD makes old links stop to work. */
export function streamerKey(slug: string): string | null {
  const { ADMIN_PASSWORD = "", KICK_CLIENT_SECRET = "" } = process.env;
  if (!ADMIN_PASSWORD && !KICK_CLIENT_SECRET) return null;
  return createHmac("sha256", `${KICK_CLIENT_SECRET}:${ADMIN_PASSWORD}`).update(`streamer:${slug}`).digest("base64url");
}

export const isStreamerKey = (slug: string, given: string | null | undefined) => {
  const key = streamerKey(slug);
  return !!key && !!given && same(given, key);
};

export const streamerCookie = (slug: string) => `ld_streamer_${slug}`;
export const isStreamer = async (slug: string) => isStreamerKey(slug, (await cookies()).get(streamerCookie(slug))?.value);
