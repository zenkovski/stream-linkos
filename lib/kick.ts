// All Kick-specific code lives here. Official API only: https://docs.kick.com
// Do not add undocumented endpoints. The Kick developer terms forbid them.
import { createPublicKey, verify } from "node:crypto";

const API = "https://api.kick.com/public/v1";
const CHAT_EVENT = "chat.message.sent";
const STREAM_EVENT = "livestream.status.updated";
const EVENTS = [CHAT_EVENT, STREAM_EVENT];

export type KickChannel = { slug: string; broadcasterId: number; avatar: string | null };
export type StreamStatus = { broadcasterId: number; liveSince: Date | null };
export type ChatMessage = { broadcasterId: number; username: string; content: string };

/** Without keys the app still works, but links are added by hand. */
export const hasKeys = () => !!(process.env.KICK_CLIENT_ID && process.env.KICK_CLIENT_SECRET);

/** Accepts "restt" or "https://kick.com/restt". Returns null when it is not a valid slug. */
export function parseSlug(input: string): string | null {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?kick\.com\//, "")
    .replace(/[/?#].*$/, "");
  return /^[a-z0-9][a-z0-9_-]{0,24}$/.test(slug) ? slug : null;
}

let token: { value: string; expires: number } | null = null;

async function appToken(): Promise<string> {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.KICK_CLIENT_ID!,
      client_secret: process.env.KICK_CLIENT_SECRET!,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Kick token: ${res.status}`);
  const j = await res.json();
  token = { value: j.access_token, expires: Date.now() + (Number(j.expires_in) - 60) * 1000 };
  return token.value;
}

async function api(path: string, init: RequestInit = {}, tries = 4): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${await appToken()}`, "content-type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 401) token = null;
  // Too many calls at once, for example when many channels start together: wait, then try again.
  if (res.status === 429 && tries > 1) {
    await new Promise((r) => setTimeout(r, Math.min(Number(res.headers.get("retry-after")) || 3, 20) * 1000));
    return api(path, init, tries - 1);
  }
  if (!res.ok) throw new Error(`Kick ${path.split("?")[0]}: ${res.status}`);
  return res.status === 204 ? null : (await res.json()).data;
}

const startOf = (time: unknown) => {
  const d = new Date(String(time));
  return d.getTime() > 0 ? d : new Date();
};

/** Start of the running stream by Kick user ID, or null when the stream is off. Asks for up to 50 channels in one call. */
export async function fetchLive(ids: number[]): Promise<Map<number, Date | null>> {
  const found = new Map<number, Date | null>();
  for (let i = 0; i < ids.length; i += 50) {
    const query = ids.slice(i, i + 50).map((id) => `broadcaster_user_id=${id}`).join("&");
    for (const c of (await api(`/channels?${query}`)) ?? []) found.set(c.broadcaster_user_id, c.stream?.is_live ? startOf(c.stream.start_time) : null);
  }
  return found;
}

/** Returns null when the channel does not exist. */
export async function fetchChannel(slug: string): Promise<KickChannel | null> {
  const [channel] = (await api(`/channels?slug=${encodeURIComponent(slug)}`)) ?? [];
  if (!channel) return null;
  const id: number = channel.broadcaster_user_id;
  const [user] = (await api(`/users?id=${id}`).catch(() => null)) ?? [];
  return { slug: channel.slug, broadcasterId: id, avatar: user?.profile_picture || null };
}

const ourSubscriptions = async (broadcasterId: number): Promise<{ id: string; event: string }[]> =>
  ((await api(`/events/subscriptions?broadcaster_user_id=${broadcasterId}`)) ?? []).filter(
    (s: { event: string }) => EVENTS.includes(s.event),
  );

/** Asks Kick to send new chat messages and stream starts and ends to our webhook. */
export async function subscribeChat(broadcasterId: number) {
  const have = (await ourSubscriptions(broadcasterId)).map((s) => s.event);
  const missing = EVENTS.filter((e) => !have.includes(e));
  if (!missing.length) return;
  const made = await api("/events/subscriptions", {
    method: "POST",
    body: JSON.stringify({ broadcaster_user_id: broadcasterId, events: missing.map((name) => ({ name, version: 1 })), method: "webhook" }),
  });
  const error = made?.find((m: { error?: string }) => m.error)?.error;
  if (error) throw new Error(`Kick subscription: ${error}`);
}

export async function unsubscribeChat(broadcasterId: number) {
  const ids = (await ourSubscriptions(broadcasterId)).map((s) => `id=${encodeURIComponent(s.id)}`);
  if (ids.length) await api(`/events/subscriptions?${ids.join("&")}`, { method: "DELETE" });
}

let key: { pem: string; loaded: number } | null = null;

/** Kick can change its key at any time, so we load it again after a failed check. */
async function publicKey(fresh: boolean): Promise<string> {
  const age = Date.now() - (key?.loaded ?? 0);
  if (key && age < (fresh ? 60_000 : 3_600_000)) return key.pem;
  const res = await fetch(`${API}/public-key`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Kick public key: ${res.status}`);
  const text = await res.text();
  const pem: string = text.startsWith("{") ? JSON.parse(text).data.public_key : text;
  key = { pem, loaded: Date.now() };
  return pem;
}

export function checkSignature(pem: string, headers: Headers, body: string): boolean {
  const id = headers.get("kick-event-message-id");
  const time = headers.get("kick-event-message-timestamp");
  const signature = headers.get("kick-event-signature");
  if (!id || !time || !signature) return false;
  if (!(Math.abs(Date.now() - Date.parse(time)) < 10 * 60_000)) return false;
  try {
    return verify("RSA-SHA256", Buffer.from(`${id}.${time}.${body}`), createPublicKey(pem), Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

export async function isFromKick(headers: Headers, body: string): Promise<boolean> {
  if (!headers.get("kick-event-signature")) return false;
  return checkSignature(await publicKey(false), headers, body) || checkSignature(await publicKey(true), headers, body);
}

export function parseChatEvent(headers: Headers, body: string): ChatMessage | null {
  if (headers.get("kick-event-type") !== CHAT_EVENT) return null;
  const e = JSON.parse(body);
  if (typeof e.content !== "string" || !e.sender?.username || !e.broadcaster?.user_id) return null;
  return { broadcasterId: e.broadcaster.user_id, username: e.sender.username, content: e.content };
}

export function parseStreamEvent(headers: Headers, body: string): StreamStatus | null {
  if (headers.get("kick-event-type") !== STREAM_EVENT) return null;
  const e = JSON.parse(body);
  if (typeof e.is_live !== "boolean" || !e.broadcaster?.user_id) return null;
  return { broadcasterId: e.broadcaster.user_id, liveSince: e.is_live ? startOf(e.started_at) : null };
}
