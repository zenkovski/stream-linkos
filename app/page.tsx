import { Backdrop } from "@/components/backdrop";
import { GithubIcon } from "@/components/github-icon";
import { Lava } from "@/components/lava";
import { ChannelList } from "@/components/channel-list";
import { LiveCount } from "@/components/live-count";
import { ConnectForm } from "@/components/connect-form";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function Home() {
  const admin = await isAdmin();
  const github = process.env.GITHUB_URL?.startsWith("https://") ? process.env.GITHUB_URL : null;
  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 content-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-20">
      <Backdrop />
      <Lava />
      <div className="space-y-6">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">To nejlepší z Kick chatu na <span className="text-primary">jednom místě</span></h1>
        <p className="max-w-md text-lg text-foreground/85">Odkazy od diváků jako karty. A žebříček lidí, kteří v chatu dělají největší bordel.</p>
        {github && (
          <div className="max-w-md space-y-3 pt-2">
            <p className="text-foreground/85">Kód je veřejně na GitHubu. Kdo chce, může si ho vzít a upravit podle sebe. Návod je u něj.</p>
            <a href={github} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-12 items-center gap-2.5 rounded-full px-5 font-semibold transition-colors hover:text-primary">
              <GithubIcon /> Otevřít na GitHubu
            </a>
          </div>
        )}
      </div>
      <div className="min-w-0 self-center">
        <section aria-labelledby="kanaly">
          <h2 id="kanaly" className="mb-3 flex items-center gap-3 text-xl font-semibold">Kanály <LiveCount /></h2>
          <ChannelList take={3} />
        </section>
        <ConnectForm admin={admin} />
      </div>
    </main>
  );
}
