import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Backdrop } from "@/components/backdrop";
import { GithubIcon } from "@/components/github-icon";
import { Lava } from "@/components/lava";
import { ChannelRequests } from "@/components/channel-requests";
import { ConnectForm } from "@/components/connect-form";
import { Visits } from "@/components/visits";
import { isAdmin } from "@/lib/admin";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { DEMO_SLUG } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const channels = await db.channel.findMany({ include: { _count: { select: { links: true } } }, orderBy: { createdAt: "asc" } });
  const admin = await isAdmin();
  const github = process.env.GITHUB_URL?.startsWith("https://") ? process.env.GITHUB_URL : null;
  const requests = admin ? await db.channelRequest.findMany({ orderBy: { createdAt: "asc" } }) : [];
  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 content-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-20">
      <Backdrop />
      <Lava />
      <div className="space-y-6">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">To nejlepší z Kick chatu na <span className="text-primary">jednom místě</span></h1>
        <p className="max-w-md text-lg text-foreground/85">Odkazy od diváků jako karty. A žebříček divočáků, kteří dělají největší bordel.</p>
        {github && (
          <div className="max-w-md space-y-3 pt-2">
            <p className="text-foreground/85">Kód je veřejně na GitHubu. Kdo chce, může si ho vzít a upravit podle sebe. Návod je u něj.</p>
            <a href={github} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-12 items-center gap-2.5 rounded-full px-5 font-semibold transition-colors hover:text-primary">
              <GithubIcon /> Otevřít na GitHubu
            </a>
          </div>
        )}
      </div>
      <div className="self-center">
      {channels.length > 0 && (
        <section aria-labelledby="kanaly">
          <h2 id="kanaly" className="mb-3 text-xl font-semibold">Kanály</h2>
          <ul className="space-y-2">
            {channels.map((c) => {
              const demo = c.slug === DEMO_SLUG;
              return (
                <li key={c.id}>
                  <Link href={`/c/${c.slug}`} className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-primary">
                    <Avatar src={avatarFor(c)} name={demo ? "U" : c.slug} className="size-14 text-xl" />
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-semibold">{demo ? "Ukázka" : c.slug}</span>
                      <span className="text-sm text-muted-foreground">
                        {demo ? "Vymyšlená data na vyzkoušení" : `Karet: ${c._count.links}. Stream ${getStatus(c.slug).live ? "běží" : "je vypnutý"}.`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <ConnectForm admin={admin} />
      {requests.length > 0 && <ChannelRequests slugs={requests.map((r) => r.slug)} />}
      {admin && <Visits />}
      </div>
    </main>
  );
}
