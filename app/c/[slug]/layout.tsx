import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChannelHeader } from "@/components/channel-header";
import { LiveProvider } from "@/components/live";
import { isAdmin } from "@/lib/admin";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { hasKeys } from "@/lib/kick";
import { isStreamer, streamerKey } from "@/lib/streamer";
import { DEMO_SLUG } from "@/lib/types";

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${slug === DEMO_SLUG ? "Ukázka" : slug} | Stream Linkos` };
}

export default async function ChannelLayout({ children, params }: Props) {
  const { slug } = await params;
  const channel = await db.channel.findUnique({ where: { slug } });
  if (!channel) notFound();
  const admin = await isAdmin();
  const key = admin ? streamerKey(slug) : null;
  return (
    <LiveProvider key={slug} slug={slug} initial={getStatus(slug)}>
      <ChannelHeader slug={slug} avatar={avatarFor(channel)} active={channel.active} demo={slug === DEMO_SLUG} canSwitch={hasKeys() && admin} isStreamer={await isStreamer(slug)} streamerLink={key && `/api/channels/${slug}/streamer?klic=${key}`} />
      {children}
    </LiveProvider>
  );
}
