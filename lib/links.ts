import { createHash } from "node:crypto";

export type Platform = "tiktok" | "youtube" | "x" | "instagram" | "image" | "other";
export type NormalizedLink = { url: string; hash: string; platform: Platform; host: string };

// Full http(s) links, plus known platforms written without a protocol.
const URL_RE =
  /(?:https?:\/\/|(?<![\w./@-])(?=(?:www\.|m\.|vm\.|vt\.)?(?:tiktok\.com|youtube\.com|youtu\.be|x\.com|twitter\.com|instagram\.com)\/))[^\s<>"'`]+/gi;

export function extractUrls(text: string): string[] {
  const found = (text.match(URL_RE) ?? []).map((u) => {
    const clean = u.replace(/[.,!?;:)\]}]+$/, "");
    return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  });
  return [...new Set(found)].slice(0, 5);
}

/** Short TikTok links hide the video ID, so they need one redirect lookup before dedupe. */
export function isShortLink(raw: string): boolean {
  try {
    const u = new URL(raw);
    return /^(vm|vt)\.tiktok\.com$/i.test(u.hostname) || (/(^|\.)tiktok\.com$/i.test(u.hostname) && u.pathname.startsWith("/t/"));
  } catch {
    return false;
  }
}

const TRACKING = /^(utm_.*|fbclid|gclid|igshid?|is_from_webapp|sender_device|mc_cid|mc_eid)$/i;

// Sites for screenshots, and addresses that end like a picture.
const IMAGE_HOSTS = ["prnt.sc", "prntscr.com", "imgur.com", "gyazo.com", "ibb.co", "postimg.cc", "snipboard.io", "ctrlv.cz", "ctrlv.sk", "ctrlv.link"];
const DISCORD_FILES = /^(cdn\.discordapp\.com|media\.discordapp\.net)$/;
const isImage = (host: string, pathname: string) =>
  /\.(png|jpe?g|webp|gif|avif)$/i.test(pathname) || (pathname.length > 1 && domainMatches(host, IMAGE_HOSTS));

export function normalizeUrl(raw: string): NormalizedLink | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !/[a-z]/i.test(u.hostname.split(".").slice(1).pop() ?? "") || u.username || u.password) return null;

  const host = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  const make = (platform: Platform, url: string, key = url): NormalizedLink => ({
    url,
    platform,
    host,
    hash: createHash("sha256").update(key).digest("hex"),
  });

  if (host === "youtu.be" || host === "youtube.com" || host === "music.youtube.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : (u.searchParams.get("v") ?? (/^(shorts|live|embed)$/.test(parts[0] ?? "") ? parts[1] : undefined));
    if (id && /^[\w-]{11}$/.test(id)) return make("youtube", `https://www.youtube.com/watch?v=${id}`);
  }
  if (host === "x.com" || host === "twitter.com") {
    const i = parts.indexOf("status");
    const id = i > 0 ? parts[i + 1]?.match(/^\d+/)?.[0] : undefined;
    // The ID alone identifies a post. The user name in the URL can differ.
    if (id) return make("x", `https://x.com/${parts[i - 1]}/status/${id}`, `x:${id}`);
    return make("x", `https://x.com/${parts.join("/")}`);
  }
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const i = parts.findIndex((p) => p === "video" || p === "photo");
    const id = i >= 0 ? parts[i + 1]?.match(/^\d+/)?.[0] : undefined;
    if (id) return make("tiktok", `https://www.tiktok.com/${parts[i - 1] ?? "@"}/${parts[i]}/${id}`, `tiktok:${id}`);
    return make("tiktok", `https://${host === "tiktok.com" ? "www.tiktok.com" : host}/${parts.join("/")}`);
  }
  if (host === "instagram.com") {
    const i = parts.findIndex((p) => /^(p|reel|reels|tv)$/.test(p));
    const id = i >= 0 ? parts[i + 1] : undefined;
    if (id) return make("instagram", `https://www.instagram.com/${parts[i] === "p" ? "p" : "reel"}/${id}/`, `instagram:${id}`);
    return make("instagram", `https://www.instagram.com/${parts.join("/")}`);
  }

  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  const url = u.toString().replace(/\/$/, "");
  // Discord signs the address of a file again and again. Only the path says which file it is.
  const key = DISCORD_FILES.test(host) ? `discord:${u.pathname}` : url.replace(/^https?:\/\/(www\.)?/i, "");
  return make(host.endsWith("youtube.com") ? "youtube" : isImage(host, u.pathname) ? "image" : "other", url, key);
}

/** Matches the domain itself and all its subdomains. */
export const domainMatches = (host: string, domains: string[]) =>
  domains.some((d) => host === d || host.endsWith(`.${d}`));
