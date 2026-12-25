import { notFound } from "next/navigation";
import { Feed } from "@/components/feed";
import { loadFeed } from "@/lib/cards";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { isStreamer } from "@/lib/streamer";
import { DEMO_SLUG } from "@/lib/types";
import { readVoter } from "@/lib/voter";

export const dynamic = "force-dynamic";

export default async function LinksPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const channel = await db.channel.findUnique({ where: { slug } });
  if (!channel) notFound();
  const demo = slug === DEMO_SLUG;
  const [admin, streamer, initial] = await Promise.all([isAdmin(), isStreamer(slug), readVoter().then((v) => loadFeed(channel.id, v))]);
  return <Feed key={slug} slug={slug} streamerName={demo ? "streamer" : slug} canAdd={!demo && admin} isStreamer={streamer && !admin} initial={initial} />;
}
