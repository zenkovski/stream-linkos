import { rm } from "node:fs/promises";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { thumbFile } from "./preview";
import type { Card, FeedData } from "./types";

const include = {
  submissions: { select: { username: true }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.LinkInclude;

type Votes = Map<string, { likes: number; dislikes: number }>;

async function countVotes(linkIds: string[]): Promise<Votes> {
  const votes: Votes = new Map();
  for (const v of await db.linkVote.groupBy({ by: ["linkId", "value"], where: { linkId: { in: linkIds } }, _count: { _all: true } })) {
    const row = votes.get(v.linkId) ?? { likes: 0, dislikes: 0 };
    row[v.value > 0 ? "likes" : "dislikes"] = v._count._all;
    votes.set(v.linkId, row);
  }
  return votes;
}

function toCard(l: Prisma.LinkGetPayload<{ include: typeof include }>, votes: Votes): Card {
  const counts = new Map<string, number>();
  for (const s of l.submissions) if (s.username) counts.set(s.username, (counts.get(s.username) ?? 0) + 1);
  const p = l.previewJson as { failed?: boolean; icon?: boolean; description?: string } | null;
  return {
    id: l.id,
    number: l.number,
    url: l.url,
    platform: l.platform,
    title: l.title,
    author: l.author,
    description: p?.description ?? null,
    thumbUrl: p?.icon ? null : l.thumbUrl,
    iconUrl: p?.icon ? l.thumbUrl : null,
    preview: !p ? "loading" : p.failed ? "failed" : "ok",
    ...(votes.get(l.id) ?? { likes: 0, dislikes: 0 }),
    seenByStreamer: !!l.seenByStreamerAt,
    queuedAt: l.queuedAt?.toISOString() ?? null,
    hidden: l.status !== "active",
    sentCount: l.submissions.length,
    first: l.submissions[0]?.username || null,
    senders: [...counts].map(([username, count]) => ({ username, count })),
    firstSeenAt: l.firstSeenAt.toISOString(),
    lastSeenAt: l.lastSeenAt.toISOString(),
  };
}

export async function getCard(id: string): Promise<Card> {
  return toCard(await db.link.findUniqueOrThrow({ where: { id }, include }), await countVotes([id]));
}

/** All cards, plus the own votes of this visitor. */
export async function loadFeed(channelId: string, voter: string | undefined): Promise<FeedData> {
  const links = await db.link.findMany({
    where: { channelId, status: "active" },
    include,
    orderBy: { number: "desc" },
    take: 500,
  });
  const ids = links.map((l) => l.id);
  const [votes, own] = await Promise.all([
    countVotes(ids),
    voter ? db.linkVote.findMany({ where: { voterKey: `web:${voter}`, linkId: { in: ids } } }) : [],
  ]);
  return { cards: links.map((l) => toCard(l, votes)), mine: Object.fromEntries(own.map((v) => [v.linkId, v.value])) };
}

/** Deletes cards with their votes and pictures. A hidden card stays as an empty row, so the same link cannot come back. */
export async function deleteCards(where: Prisma.LinkWhereInput) {
  const links = await db.link.findMany({ where: { ...where, status: { not: "hidden" } }, select: { id: true, thumbUrl: true } });
  for (let i = 0; i < links.length; i += 200) {
    const part = links.slice(i, i + 200);
    const linkId = { in: part.map((l) => l.id) };
    await db.$transaction([db.linkVote.deleteMany({ where: { linkId } }), db.submission.deleteMany({ where: { linkId } }), db.link.deleteMany({ where: { id: linkId } })]);
    for (const l of part) if (l.thumbUrl) await rm(thumbFile(l.thumbUrl), { force: true });
  }
}
