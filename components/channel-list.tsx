import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { DEMO_SLUG } from "@/lib/types";

/** All channels with a link to their page. The ones that stream now are first. */
export async function ChannelList({ take, className = "space-y-2" }: { take?: number; className?: string }) {
  const rows = await db.channel.findMany({ include: { _count: { select: { links: true } } }, orderBy: { createdAt: "asc" } });
  const channels = rows.map((c) => ({ ...c, live: getStatus(c.slug).live })).sort((a, b) => Number(b.live) - Number(a.live));
  if (!channels.length) return <p className="text-muted-foreground">Zatím tu žádný kanál není.</p>;
  return (
    <>
      <ul className={className}>
        {channels.slice(0, take).map((c) => {
          const demo = c.slug === DEMO_SLUG;
          return (
            <li key={c.id}>
              <Link href={`/c/${c.slug}`} className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-primary">
                <Avatar src={avatarFor(c)} name={demo ? "U" : c.slug} className="size-14 text-xl" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">{demo ? "Ukázka" : c.slug}</span>
                  <span className="text-sm text-muted-foreground">
                    {demo ? "Vymyšlená data na vyzkoušení" : `Karet: ${c._count.links}. Stream ${c.live ? "běží" : "je vypnutý"}.`}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {take && channels.length > take && (
        <Link href="/kanaly" className="mt-3 inline-block font-medium text-primary hover:underline">Všechny kanály ({channels.length})</Link>
      )}
    </>
  );
}
