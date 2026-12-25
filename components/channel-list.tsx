import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { LiveDot } from "@/components/live-dot";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { DEMO_SLUG } from "@/lib/types";

/** All channels with a link to their page. The ones that stream now are first. `take` = how many to show, or up to 6 when more of them stream. */
export async function ChannelList({ take, className = "space-y-2" }: { take?: number; className?: string }) {
  const rows = await db.channel.findMany({ include: { _count: { select: { links: true } } }, orderBy: { createdAt: "asc" } });
  const channels = rows.map((c) => ({ ...c, live: getStatus(c.slug).live })).sort((a, b) => Number(b.live) - Number(a.live));
  const shown = take && Math.max(take, Math.min(6, channels.filter((c) => c.live).length));
  if (!channels.length) return <p className="text-muted-foreground">Zatím tu žádný kanál není.</p>;
  return (
    <>
      <ul className={className}>
        {channels.slice(0, shown).map((c) => {
          const demo = c.slug === DEMO_SLUG;
          return (
            <li key={c.id}>
              <Link href={`/c/${c.slug}`} className={`flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-primary ${c.live ? "border-live/60" : ""}`}>
                <span className="relative shrink-0">
                  <Avatar src={avatarFor(c)} name={demo ? "U" : c.slug} className="size-14 text-xl" />
                  {c.live && <LiveDot className="absolute right-0 bottom-0 size-4 border-[3px] border-card" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">{demo ? "Ukázka" : c.slug}</span>
                  <span className="text-sm text-muted-foreground">
                    {demo ? "Vymyšlená data na vyzkoušení" : <>{c.live ? <span className="font-medium text-live">Živě</span> : "Stream je vypnutý"}. Karet: {c._count.links}</>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown && channels.length > shown && (
        <Link href="/kanaly" className="mt-3 inline-block font-medium text-primary hover:underline">Všechny kanály ({channels.length})</Link>
      )}
    </>
  );
}
