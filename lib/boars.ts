// "Divočáci" (wild boars) = the loudest people in chat.
import { createHmac, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { countEmotes } from "./emotes";
import { deleteCards } from "./cards";

const DAY = 86_400_000;

export const SORTS = { messages: "Nejvíc zpráv", repeats: "Nejvíc opakuje", emotes: "Nejvíc emoji", votes: "Nejvíc hlasů" } as const;
export type Sort = keyof typeof SORTS;
export type Boar = { userKey: string; username: string; messages: number; repeats: number; emotes: number; votes: number };

// New random key after each start. Nobody can turn a hash back into the message.
const g = globalThis as unknown as { textKey?: Buffer };
const textKey = (g.textKey ??= randomBytes(32));
const hashText = (text: string) => createHmac("sha256", textKey).update(text.trim().toLowerCase()).digest("base64url").slice(0, 16);

export const toUserKey = (name: string) => name.trim().replace(/^@/, "").toLowerCase();

export async function recordMessage(channelId: string, username: string, content: string, createdAt = new Date()) {
  await db.message.create({
    data: { channelId, userKey: toUserKey(username), username, textHash: hashText(content), emotes: countEmotes(content), createdAt },
  });
}

/** Moves the vote when the voter already has one. Returns false when nobody with this name wrote in chat. */
export async function voteBoar(channelId: string, voterKey: string, target: string): Promise<boolean> {
  const userKey = toUserKey(target);
  if (!(await db.message.findFirst({ where: { channelId, userKey }, select: { id: true } }))) return false;
  await db.boarVote.upsert({
    where: { channelId_voterKey: { channelId, voterKey } },
    create: { channelId, voterKey, userKey },
    update: { userKey, createdAt: new Date() },
  });
  return true;
}

export async function isOptedOut(channelId: string, username: string): Promise<boolean> {
  return !!(await db.optOut.findUnique({ where: { channelId_userKey: { channelId, userKey: toUserKey(username) } } }));
}

/** Deletes everything we know about one person. With `forever`, we also stop to track them. */
export async function forgetPerson(channelId: string, username: string, forever: boolean) {
  const userKey = toUserKey(username);
  // Old rows can hold the name with capital letters, so match without case.
  const sent = await db.submission.findMany({ where: { link: { channelId } }, select: { id: true, username: true } });
  await db.$transaction([
    db.message.deleteMany({ where: { channelId, userKey } }),
    db.boarVote.deleteMany({ where: { channelId, OR: [{ userKey }, { voterKey: `kick:${userKey}` }] } }),
    db.submission.updateMany({
      where: { id: { in: sent.filter((s) => toUserKey(s.username) === userKey).map((s) => s.id) } },
      data: { username: "" },
    }),
    ...(forever
      ? [db.optOut.upsert({ where: { channelId_userKey: { channelId, userKey } }, create: { channelId, userKey }, update: {} })]
      : []),
  ]);
}

/** Chat command: "!divocak jmeno" */
export async function handleBoarCommand(channelId: string, username: string, text: string) {
  const target = text.match(/^!divo[cč][aá]k\s+(@?[\w-]+)\s*$/i)?.[1];
  if (target) await voteBoar(channelId, `kick:${toUserKey(username)}`, target);
}

export async function listBoars(channelId: string, sort: Sort): Promise<Boar[]> {
  const since = new Date(Date.now() - DAY);
  const order = { messages: Prisma.sql`messages`, repeats: Prisma.sql`repeats`, emotes: Prisma.sql`emotes`, votes: Prisma.sql`votes` }[sort];
  const rows = await db.$queryRaw<Record<keyof Boar, string | bigint | number>[]>`
    SELECT m."userKey", MAX(m."username") AS username,
           COUNT(*) AS messages,
           COUNT(*) - COUNT(DISTINCT m."textHash") AS repeats,
           SUM(m."emotes") AS emotes,
           (SELECT COUNT(*) FROM "BoarVote" v WHERE v."channelId" = m."channelId" AND v."userKey" = m."userKey") AS votes
    FROM "Message" m
    WHERE m."channelId" = ${channelId} AND m."createdAt" >= ${since}
    GROUP BY m."userKey"
    ORDER BY ${order} DESC, messages DESC, m."userKey"`;
  return rows.map((r) => ({
    userKey: String(r.userKey),
    username: String(r.username),
    messages: Number(r.messages),
    repeats: Number(r.repeats),
    emotes: Number(r.emotes),
    votes: Number(r.votes),
  }));
}

export type Sent = { number: number; url: string; title: string | null };

/** Which visible cards each person sent. Goes away together with the names. */
export async function listSent(channelId: string): Promise<Map<string, Sent[]>> {
  const rows = await db.submission.findMany({
    where: { username: { not: "" }, link: { channelId, status: "active" } },
    select: { username: true, link: { select: { number: true, url: true, title: true } } },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });
  const people = new Map<string, Sent[]>();
  for (const { username, link } of rows) {
    const key = toUserKey(username);
    const list = people.get(key) ?? [];
    if (!list.some((l) => l.number === link.number)) people.set(key, [...list, link]);
  }
  return people;
}

/** Who sent the first card that is still here. */
export async function firstSender(channelId: string): Promise<string | null> {
  const first = await db.submission.findFirst({ where: { link: { channelId, status: "active" } }, orderBy: { createdAt: "asc" }, select: { username: true } });
  return first?.username ? toUserKey(first.username) : null;
}

const AFTER_STREAM = 30 * 60_000; // a stream that drops and comes back keeps its ranking

/** Names go 30 minutes after the stream, at the latest after 24 hours (Kick rule). Cards and pictures go after the stream too. */
export async function cleanOldData() {
  const old = { createdAt: { lt: new Date(Date.now() - DAY) } };
  await db.$transaction([
    db.message.deleteMany({ where: old }),
    db.boarVote.deleteMany({ where: old }),
    db.submission.updateMany({ where: { ...old, username: { not: "" } }, data: { username: "" } }),
  ]);
  for (const { id: channelId, endedAt } of await db.channel.findMany({ where: { liveSince: null, endedAt: { lt: new Date(Date.now() - AFTER_STREAM) } }, select: { id: true, endedAt: true } })) {
    await db.$transaction([
      db.message.deleteMany({ where: { channelId } }),
      db.boarVote.deleteMany({ where: { channelId } }),
      db.submission.updateMany({ where: { link: { channelId }, username: { not: "" } }, data: { username: "" } }),
    ]);
    // A card that the admin adds between streams stays until the end of the next one.
    await deleteCards({ channelId, firstSeenAt: { lt: new Date(endedAt!.getTime() + AFTER_STREAM) } });
  }
}
