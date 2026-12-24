import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Platform } from "./links";
import { readLimited, safeFetch } from "./safe-fetch";

export const THUMB_DIR = path.join(process.cwd(), "data", "thumbs");
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export type Preview = { title?: string; author?: string; description?: string; image?: string; likes?: number; isImage?: boolean };

async function getJson(url: string) {
  const { res } = await safeFetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return JSON.parse((await readLimited(res, 1_000_000, true)).toString("utf8"));
}

async function oembed(endpoint: string): Promise<Preview> {
  const j = await getJson(endpoint);
  return { title: j.title, author: j.author_name, image: j.thumbnail_url };
}

/** TikTok gives the picture and text only sometimes. tnktok.com (like fxtwitter for X) knows at least the text. */
async function tiktok(url: string): Promise<Preview> {
  const p = await oembed(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
  const user = url.match(/\/(@[\w.-]+)\//)?.[1];
  if (!p.title) p.title = await tiktokText(url).catch(() => undefined);
  return { ...p, title: p.title || (user ? `Video od ${user}` : "Video z TikToku"), author: p.author || user };
}

async function tiktokText(url: string): Promise<string | undefined> {
  const { res } = await safeFetch(url.replace("www.tiktok.com", "www.tnktok.com"));
  if (!res.ok) return;
  const html = (await readLimited(res, 200_000)).toString("utf8");
  const text = readMeta(html)["og:description"];
  return text && /og:video|og:image/.test(html) ? text : undefined; // an error page has no media
}

async function tweet(url: string): Promise<Preview> {
  const path = new URL(url).pathname;
  try {
    const t = (await getJson(`https://api.fxtwitter.com${path}`)).tweet;
    const m = t.media ?? t.quote?.media;
    return {
      title: t.text,
      author: `@${t.author.screen_name}`,
      image: m?.videos?.[0]?.thumbnail_url ?? m?.photos?.[0]?.url,
      likes: t.likes,
    };
  } catch {
    const t = await getJson(`https://api.vxtwitter.com${path}`);
    const m = t.media_extended?.[0];
    return { title: t.text, author: `@${t.user_screen_name}`, image: m?.thumbnail_url ?? m?.url, likes: t.likes };
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? all;
    const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });

// Strangers choose the page, and one slow page would stop the whole server.
// So we read the text once from start to end. Do not use a pattern like /<meta[^>]*>/ here: it starts again at each "<meta".
function* tagsOf(html: string, start: RegExp): Generator<{ tag: string; end: number }> {
  const re = new RegExp(start.source, "gi");
  while (re.exec(html)) {
    const from = re.lastIndex;
    const end = html.indexOf(">", from);
    if (end < 0) return; // no tag ends after this place
    yield { tag: html.slice(from, end), end: end + 1 };
    re.lastIndex = end + 1;
  }
}

function readMeta(html: string): Record<string, string> {
  const meta: Record<string, string> = Object.create(null); // the page chooses the keys
  for (const { tag } of tagsOf(html, /<meta\b/)) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']?([\w:.-]+)/i)?.[1]?.toLowerCase();
    const c = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (key && c) meta[key] ??= decode(c[1] ?? c[2]).trim();
  }
  return meta;
}

function readTitle(html: string): string {
  for (const { end } of tagsOf(html, /<title\b/)) {
    const close = html.indexOf("<", end);
    return decode(html.slice(end, close < 0 ? undefined : close)).trim();
  }
  return "";
}

export function parseOg(html: string, base: string): Preview {
  const meta = readMeta(html);
  const title = meta["og:title"] || meta["twitter:title"] || readTitle(html);
  const img = meta["og:image"] || meta["twitter:image"];
  let image: string | undefined;
  try {
    image = img ? new URL(img, base).toString() : undefined;
  } catch {}
  const description = meta["og:description"] || meta["description"] || meta["twitter:description"];
  return { title: title || undefined, description: description || undefined, author: meta["og:site_name"] || new URL(base).hostname.replace(/^www\./, ""), image };
}

async function og(target: string): Promise<Preview> {
  const { res, url } = await safeFetch(target);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (type.startsWith("image/")) {
    await res.body?.cancel();
    if (url.endsWith("imgur.com/removed.png")) throw new Error("Imgur deleted the picture");
    return { title: "Obrázek", author: new URL(url).hostname, image: url, isImage: true };
  }
  if (!type.includes("html")) throw new Error(`Not a page: ${type}`);
  return parseOg((await readLimited(res, 1_000_000)).toString("utf8"), url);
}

export async function fetchPreview(platform: Platform, url: string): Promise<Preview> {
  const q = encodeURIComponent(url);
  let p: Preview;
  if (platform === "youtube" && url.includes("watch?v=")) p = await oembed(`https://www.youtube.com/oembed?url=${q}&format=json`);
  else if (platform === "tiktok" && /\/(video|photo)\//.test(url)) p = await tiktok(url);
  else if (platform === "x" && url.includes("/status/")) p = await tweet(url);
  // Imgur does not give its pages (and albums) to servers, but it gives a single picture. The ending does not matter.
  else p = await og(url.replace(/^https?:\/\/(?:(?:www\.|m\.)?imgur\.com\/(\w{5,8})|i\.imgur\.com\/(\w+)\.(?:gifv|mp4))$/, "https://i.imgur.com/$1$2.jpg"));
  // "Name on Instagram: "text"" -> name and text
  const ig = platform === "instagram" && p.title?.match(/^(.+?) (?:on Instagram|na Instagramu) ?: ["“„]([\s\S]*?)["”“]?$/);
  if (ig) p = { ...p, author: ig[1], title: ig[2] };
  // Instagram answers with an empty login page when it blocks us.
  if (platform === "instagram" && !p.image) throw new Error("Instagram gave no preview");
  if (!p.title && !p.image) throw new Error("Empty preview");
  return { ...p, title: p.title?.slice(0, 300), author: p.author?.slice(0, 100), description: platform === "other" ? p.description?.slice(0, 300) : undefined };
}

/** Saves the image to disk and returns its local path, or null. */
export async function saveThumb(id: string, imageUrl: string): Promise<string | null> {
  try {
    const { res } = await safeFetch(imageUrl, 8000);
    const ext = IMAGE_TYPES[(res.headers.get("content-type") ?? "").split(";")[0].trim()];
    if (!res.ok || !ext) return null;
    const body = await readLimited(res, 8_000_000, true);
    await mkdir(THUMB_DIR, { recursive: true });
    await writeFile(path.join(THUMB_DIR, `${id}.${ext}`), body);
    return `/thumbs/${id}.${ext}`;
  } catch {
    return null;
  }
}
