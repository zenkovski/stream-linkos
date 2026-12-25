// Runs inside the Next.js server process: chat -> links -> database -> live updates.
import { EventEmitter } from "node:events";
import type { Channel } from "@prisma/client";
import { cleanOldData, forgetPerson, handleBoarCommand, isOptedOut, recordMessage, toUserKey } from "./boars";
import { deleteCards, getCard } from "./cards";
import { db } from "./db";
import { fetchChannel, fetchLive, hasKeys, subscribeChat, unsubscribeChat, type ChatMessage, type StreamStatus } from "./kick";
import { domainMatches, extractUrls, isShortLink, normalizeUrl, type Platform } from "./links";
import { fetchPreview, iconOf, saveThumb, siteBanner, titleFromUrl } from "./preview";
import { isDangerous } from "./safe-domain";
import { limiter } from "./limits";
import { safeFetch } from "./safe-fetch";
import { cleanOldVisits } from "./site-stats";
import type { ChatStatus } from "./types";
import { watching } from "./visits";

type State = {
  events: EventEmitter;
  channels: Map<string, { connected: boolean; live: boolean; toldAt: number; messageTimes: number[] }>;
  seenMessages: Set<string>;
  writes: Promise<unknown>;
  previewsRunning: number;
  previewQueue: (() => Promise<void>)[];
};

// Next.js can load this file more than once. The state must exist only once.
const g = globalThis as unknown as { linkdrop?: State };
const state: State = (g.linkdrop ??= {
  events: new EventEmitter().setMaxListeners(0),
  channels: new Map(),
  seenMessages: new Set(),
  writes: Promise.resolve(),
  previewsRunning: 0,
  previewQueue: [],
});

export const events = state.events; // "card:<slug>" and "status:<slug>"

function live(slug: string) {
  let c = state.channels.get(slug);
  if (!c) state.channels.set(slug, (c = { connected: false, live: false, toldAt: 0, messageTimes: [] }));
  return c;
}

export function getStatus(slug: string): ChatStatus {
  const c = state.channels.get(slug); // do not create one: anybody can ask for any name
  if (!c) return { connected: false, live: false, perMinute: 0, watching: 0 };
  const since = Date.now() - 60_000;
  c.messageTimes = c.messageTimes.filter((t) => t > since);
  return { connected: c.connected, live: c.live, perMinute: c.messageTimes.length, watching: watching(slug) };
}

function setConnected(slug: string, connected: boolean) {
  live(slug).connected = connected;
  events.emit(`status:${slug}`);
}

/** Collecting runs only from the start to the end of a stream. */
async function setLive(channel: Channel, liveSince: Date | null) {
  if (liveSince?.getTime() !== channel.liveSince?.getTime())
    await db.channel.update({ where: { id: channel.id }, data: liveSince ? { liveSince, endedAt: null } : { liveSince: null, endedAt: new Date() } });
  live(channel.slug).live = !!liveSince;
  events.emit(`status:${channel.slug}`);
}

/** Kick told us that a stream started or ended. */
export async function receiveStream(s: StreamStatus) {
  const channel = await db.channel.findUnique({ where: { broadcasterId: s.broadcasterId } });
  if (!channel?.active) return;
  live(channel.slug).toldAt = Date.now();
  await setLive(channel, s.liveSince);
}

/** Asks Kick, in case an event got lost. The channel list can be a bit late, so a fresh event wins. */
async function checkLive() {
  const channels = await db.channel.findMany({ where: { active: true, broadcasterId: { not: null } } });
  const lives = await fetchLive(channels.map((c) => c.broadcasterId!));
  for (const c of channels) {
    const liveSince = lives.get(c.broadcasterId!);
    if (liveSince === undefined || live(c.slug).toldAt > Date.now() - 180_000) continue;
    await setLive((await db.channel.findUnique({ where: { id: c.id } })) ?? c, liveSince);
  }
}

/** Adds the channel. With Kick keys it also starts to receive its chat. Other channels keep running. */
export async function addChannel(slug: string): Promise<Channel | null> {
  if (!hasKeys()) {
    await db.channelRequest.deleteMany({ where: { slug } });
    return db.channel.upsert({ where: { slug }, create: { slug }, update: {} });
  }
  const info = await fetchChannel(slug);
  if (!info) return null;
  const data = { broadcasterId: info.broadcasterId, active: true };
  const channel = await db.channel.upsert({ where: { slug: info.slug }, create: { slug: info.slug, ...data }, update: data });
  await db.channelRequest.deleteMany({ where: { slug: { in: [slug, info.slug] } } });
  const avatarUrl = info.avatar ? await saveThumb(channel.id, info.avatar) : null;
  if (avatarUrl) await db.channel.update({ where: { id: channel.id }, data: { avatarUrl } });
  await subscribeChat(info.broadcasterId);
  setConnected(channel.slug, true);
  await checkLive().catch((e) => console.error("[live]", String(e)));
  return channel;
}

export async function pauseChannel(channel: Channel) {
  if (channel.broadcasterId && hasKeys()) await unsubscribeChat(channel.broadcasterId);
  await db.channel.update({ where: { id: channel.id }, data: { active: false } });
  setConnected(channel.slug, false);
}

// Chat bots, lower case. Their links and messages do not count.
const BOTS = new Set(["botrix", "chabrbob", "kickbot", "hugefan_gg", "streamelements", "fossabot", "kicklet", "spajkkweb"]);

/** Deletes what a bot sent before we put it on the list. A card that a person sent too stays. */
export async function removeBots() {
  const userKey = { in: [...BOTS] };
  const sent = (await db.submission.findMany({ where: { username: { not: "" } }, select: { id: true, username: true } })).filter((s) => BOTS.has(toUserKey(s.username)));
  await db.message.deleteMany({ where: { userKey } });
  await db.boarVote.deleteMany({ where: { userKey } });
  await db.submission.deleteMany({ where: { id: { in: sent.map((s) => s.id) } } });
  await deleteCards({ submissions: { none: {} } });
}

/** Handles one checked webhook call. Kick can send the same message twice. */
export async function receiveChat(messageId: string, m: ChatMessage) {
  if (state.seenMessages.has(messageId)) return;
  state.seenMessages.add(messageId);
  if (state.seenMessages.size > 5000) state.seenMessages.delete(state.seenMessages.values().next().value!);

  const channel = await db.channel.findUnique({ where: { broadcasterId: m.broadcasterId } });
  if (!channel?.active) return;
  const c = live(channel.slug);
  if (!c.connected) setConnected(channel.slug, true);
  if (BOTS.has(toUserKey(m.username))) return;

  if (/^!nesleduj\s*$/i.test(m.content)) return forgetPerson(channel.id, m.username, true);
  if (/^!sleduj\s*$/i.test(m.content)) {
    await db.optOut.deleteMany({ where: { channelId: channel.id, userKey: toUserKey(m.username) } });
    return;
  }
  if (!channel.liveSince) return; // the stream is off
  c.messageTimes.push(Date.now());
  if (await isOptedOut(channel.id, m.username)) return;
  await recordMessage(channel.id, m.username, m.content);
  await handleBoarCommand(channel.id, m.username, m.content);
  await ingest(channel, m.username, m.content);
}

/** Called once at server start. */
export async function resume() {
  const clean = () => void Promise.all([cleanOldData(), cleanOldVisits()]).catch((e) => console.error("[clean]", e));
  clean();
  setInterval(clean, 600_000);

  await removeBots().catch((e) => console.error("[bots]", e));

  // Finish previews that a restart interrupted, and try again where there is no picture.
  const pending = (await db.link.findMany({ where: { status: "active" }, include: { channel: true } })).filter(
    (l) => !l.previewJson || (l.platform !== "x" && (!l.thumbUrl || (l.previewJson as { icon?: boolean }).icon)),
  );
  for (const l of pending) queuePreview(l.id, l.platform as Platform, l.url, l.channel.slug);

  // Kick drops a subscription when the webhook fails for a day, so check all channels again.
  if (!hasKeys()) return;
  const check = async () => {
    for (const c of await db.channel.findMany({ where: { active: true, broadcasterId: { not: null } } })) {
      await new Promise((r) => setTimeout(r, 1500)); // Kick stops us when the calls come too fast
      await subscribeChat(c.broadcasterId!).then(
        () => setConnected(c.slug, true),
        (e) => {
          console.error("[kick]", c.slug, e);
          setConnected(c.slug, false);
        },
      );
    }
  };
  for (const c of await db.channel.findMany({ where: { active: true } })) live(c.slug).live = !!c.liveSince;
  void check().catch((e) => console.error("[kick]", e));
  const liveCheck = () => void checkLive().catch((e) => console.error("[live]", String(e)));
  liveCheck();
  setInterval(liveCheck, 120_000);
  setInterval(() => void check().catch((e) => console.error("[kick]", e)), 900_000);
}

async function resolveShort(url: string): Promise<string> {
  if (!isShortLink(url)) return url;
  try {
    const r = await safeFetch(url);
    await r.res.body?.cancel();
    return r.url;
  } catch {
    return url;
  }
}

// Spam in chat: what is over the limit is not saved.
const TEN_MINUTES = 600_000;
const linksOfPerson = limiter(5, TEN_MINUTES);
const sameLink = limiter(1, TEN_MINUTES); // one person cannot push the count of a card up
const newCards = limiter(40, TEN_MINUTES);

/** `limited` = false for links that the admin adds by hand. */
export async function ingest(channel: Channel, username: string, text: string, limited = true): Promise<number> {
  const blocked = (channel.settings as { blockedDomains?: string[] })?.blockedDomains ?? ["kick.com"];
  const seen = new Set<string>();
  const person = `${channel.id}:${toUserKey(username)}`;
  for (const raw of extractUrls(text)) {
    if (limited && linksOfPerson(person)) break;
    const link = normalizeUrl(await resolveShort(raw));
    if (!link || seen.has(link.hash) || domainMatches(link.host, blocked)) continue;
    seen.add(link.hash);
    if (limited) {
      if (sameLink(`${person}:${link.hash}`)) continue;
      const known = await db.link.findUnique({ where: { channelId_urlHash: { channelId: channel.id, urlHash: link.hash } }, select: { id: true } });
      if (!known && ((await isDangerous(link.host)) || newCards(channel.id))) continue;
    }

    // One write at a time, so card numbers stay unique and in order.
    const write = state.writes.then(async () => {
      const where = { channelId_urlHash: { channelId: channel.id, urlHash: link.hash } };
      const submission = { create: { username } };
      if (await db.link.findUnique({ where, select: { id: true } })) {
        const { id } = await db.link.update({ where, data: { lastSeenAt: new Date(), submissions: submission } });
        return { id, isNew: false };
      }
      const last = await db.link.aggregate({ where: { channelId: channel.id }, _max: { number: true } });
      const { id } = await db.link.create({
        data: {
          channelId: channel.id,
          number: (last._max.number ?? 0) + 1,
          url: link.url,
          urlHash: link.hash,
          platform: link.platform,
          submissions: submission,
        },
      });
      return { id, isNew: true };
    });
    state.writes = write.catch(() => {});
    const { id, isNew } = await write;
    events.emit(`card:${channel.slug}`, await getCard(id));
    if (isNew) queuePreview(id, link.platform, link.url, channel.slug);
  }
  return seen.size;
}

function queuePreview(id: string, platform: Platform, url: string, slug: string, again = false) {
  state.previewQueue.push(async () => {
    let data;
    try {
      const { guesses, ...p } = await fetchPreview(platform, url);
      data = {
        title: p.title ?? null,
        ...(p.isImage && { platform: "image" }),
        author: p.author ?? null,
        thumbUrl: p.image ? await saveThumb(id, p.image) : null,
        previewJson: JSON.parse(JSON.stringify(p)),
      };
      // A small file is a button or a line, not a picture of the page.
      for (const guess of guesses ?? []) data.thumbUrl ??= await saveThumb(id, guess, 15_000);
    } catch (e) {
      data = { title: titleFromUrl(url) ?? null, thumbUrl: null, previewJson: { failed: true, error: String(e).slice(0, 200) } };
      // The site was only slow or broken for a moment: one more try in a minute.
      if (!again && /Timeout|HTTP 5/.test(String(e))) setTimeout(() => queuePreview(id, platform, url, slug, true), 60_000).unref();
    }
    // The banner of the site. When the site said no to us (403, 429), we do not ask again.
    if (!data.thumbUrl && platform === "other" && !/HTTP 4(03|29)/.test(data.previewJson.error ?? "")) {
      const banner = await siteBanner(url);
      if (banner) data.thumbUrl = await saveThumb(id, banner);
    }
    // No picture: at least the icon of the site. A post on X is its own preview, the text is enough.
    if (!data.thumbUrl && platform !== "x") {
      data.thumbUrl = await saveThumb(id, iconOf(url));
      if (data.thumbUrl) data.previewJson = { ...data.previewJson, icon: true };
    }
    await db.link.update({ where: { id }, data });
    events.emit(`card:${slug}`, await getCard(id));
  });
  pumpPreviews();
}

function pumpPreviews() {
  while (state.previewsRunning < 5 && state.previewQueue.length) {
    state.previewsRunning++;
    state.previewQueue
      .shift()!()
      .catch((e) => console.error("[preview]", e))
      .finally(() => {
        state.previewsRunning--;
        pumpPreviews();
      });
  }
}
