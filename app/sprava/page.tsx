import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChannelAdmin } from "@/components/channel-admin";
import { ChannelRequests } from "@/components/channel-requests";
import { IdeaList } from "@/components/idea-list";
import { Refresh } from "@/components/refresh";
import { SiteStats } from "@/components/site-stats";
import { Visits } from "@/components/visits";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { hasKeys } from "@/lib/kick";
import { RANGES } from "@/lib/site-report";
import { streamerKey } from "@/lib/streamer";
import { DEMO_SLUG } from "@/lib/types";

/** For everybody else this page does not exist. The admin logs in at /admin, and no public page links there. */
export async function generateMetadata(): Promise<Metadata> {
  if (!(await isAdmin())) notFound();
  return { title: "Správa | Stream Linkos", robots: { index: false } };
}
export const dynamic = "force-dynamic";

const H2 = "mb-3 text-xl font-semibold";
const when = (d: Date) => d.toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function Admin({ searchParams }: { searchParams: Promise<{ sekce?: string; dni?: string }> }) {
  if (!(await isAdmin())) notFound();
  const { sekce, dni } = await searchParams;
  const [ideas, requests] = await Promise.all([db.idea.findMany({ orderBy: { createdAt: "desc" } }), db.channelRequest.findMany({ orderBy: { createdAt: "asc" } })]);
  const tabs = [["", "Návštěvnost", 0], ["napady", "Nápady", ideas.length], ["kanaly", "Kanály", requests.length]] as const;
  const tab = tabs.find(([key]) => key === sekce)?.[0] ?? "";
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6">
      <Refresh />
      <h1 className="mb-6 text-5xl font-extrabold tracking-tight">Správa</h1>
      <nav aria-label="Části správy" className="seg glass mb-8 !static">
        {tabs.map(([key, name, count]) => (
          <Link key={key} href={key ? `/sprava?sekce=${key}` : "/sprava"} aria-current={key === tab ? "page" : undefined} className={`px-3 py-2.5 font-semibold max-sm:text-sm sm:px-5 ${key === tab ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
            {name}{count > 0 && ` (${count})`}
          </Link>
        ))}
      </nav>
      {tab === "" && <SiteStats range={RANGES.find(([n]) => String(n) === dni)?.[0] ?? 7} />}
      {tab === "napady" && (ideas.length ? <IdeaList ideas={ideas.map((i) => ({ id: i.id, text: i.text, when: when(i.createdAt) }))} /> : <p className="text-muted-foreground">Zatím žádný nápad nepřišel.</p>)}
      {tab === "kanaly" && <Channels slugs={requests.map((r) => r.slug)} />}
    </main>
  );
}

async function Channels({ slugs }: { slugs: string[] }) {
  const channels = await db.channel.findMany({ where: { slug: { not: DEMO_SLUG } }, orderBy: { slug: "asc" }, select: { slug: true, active: true, liveSince: true } });
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <section>
        <h2 className={H2}>Kanály ({channels.length})</h2>
        <ChannelAdmin
          canSwitch={hasKeys()}
          channels={channels.map((c) => ({ slug: c.slug, active: c.active, live: !!c.liveSince, streamerLink: ((key) => key && `/api/channels/${c.slug}/streamer?klic=${key}`)(streamerKey(c.slug)) }))}
        />
      </section>
      <div className="space-y-10">
        <section>
          <h2 className={H2}>Navržení streameři ({slugs.length})</h2>
          {slugs.length ? <ChannelRequests slugs={slugs} /> : <p className="text-muted-foreground">Nikdo nečeká na schválení.</p>}
        </section>
        <Visits />
      </div>
    </div>
  );
}
