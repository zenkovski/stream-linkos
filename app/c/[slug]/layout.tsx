import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChannelHeader } from "@/components/channel-header";
import { LiveProvider } from "@/components/live";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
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
  return (
    <LiveProvider key={slug} slug={slug} initial={getStatus(slug)}>
      <ChannelHeader slug={slug} avatar={avatarFor(channel)} demo={slug === DEMO_SLUG} />
      {children}
    </LiveProvider>
  );
}
