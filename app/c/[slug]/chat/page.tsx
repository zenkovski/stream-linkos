import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { ChatBoard } from "@/components/chat-board";
import { badgesOf } from "@/lib/badges";
import { firstSender, listBoars, listSent } from "@/lib/boars";
import { isAdmin } from "@/lib/admin";
import { chatWords } from "@/lib/chat-words";
import { db } from "@/lib/db";
import { SORTS, type Boar, type Sort } from "@/lib/types";
import { readVoter } from "@/lib/voter";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function BoarsPage({ params }: Props) {
  const { slug } = await params;
  const channel = await db.channel.findUnique({ where: { slug } });
  if (!channel) notFound();

  const words = chatWords(slug);
  const at = new Date().getTime();
  const admin = await isAdmin();
  const voter = await readVoter();
  const [everybody, mine, top, sent, first] = await Promise.all([
    listBoars(channel.id, "messages"),
    voter ? db.boarVote.findUnique({ where: { channelId_voterKey: { channelId: channel.id, voterKey: `web:${voter}` } } }) : null,
    db.boarVote.groupBy({ by: ["userKey"], where: { channelId: channel.id }, _count: { _all: true }, orderBy: { _count: { userKey: "desc" } }, take: 2 }),
    listSent(channel.id),
    firstSender(channel.id),
  ]);
  const tops = Object.fromEntries((Object.keys(SORTS) as Sort[]).map((k) => [k, new Set([...everybody].sort((a, b) => b[k] - a[k] || b.messages - a.messages).slice(0, 100))])) as Record<Sort, Set<Boar>>;
  // The first 100 of each order, the browser sorts them.
  const people = everybody.filter((p) => (Object.keys(SORTS) as Sort[]).some((k) => tops[k].has(p)));
  const badges = badgesOf(everybody, sent, first);
  const tie = top.length > 1 && top[0]._count._all === top[1]._count._all;
  const winner = top[0] && !tie ? await db.message.findFirst({ where: { channelId: channel.id, userKey: top[0].userKey }, select: { username: true } }) : null;

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
      <AutoRefresh at={at} />
      <h1 className="pb-5 text-4xl font-semibold sm:text-5xl tracking-tight text-balance">
        {winner ? <>{words.winner}: <span className="text-primary">{winner.username}</span></> : tie ? words.tie : words.who}
      </h1>
      <ChatBoard slug={slug} person={words.person} people={people} badges={badges} sent={sent} mine={mine?.userKey ?? null} admin={admin} />
      <p className="mt-3 text-sm text-muted-foreground">Text zpráv neukládáme, jen počty. V chatu jde hlasovat takhle: {words.command} jmeno. Kdo napíše !nesleduj, toho appka smaže a dál nesleduje.</p>
    </main>
  );
}
