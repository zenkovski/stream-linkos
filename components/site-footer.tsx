import { ArrowUp, Heart } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { FaceStrip } from "@/components/face-strip";
import { GithubIcon } from "@/components/github-icon";
import { Logo } from "@/components/logo";

const web = (url?: string) => (url?.startsWith("https://") ? url : null);
const OUT = { target: "_blank", rel: "noopener noreferrer" };
const LINK = "inline-flex min-h-10 items-center gap-2 hover:text-foreground";

const COLUMNS = [
  { name: "Web", links: [["/", "Domů"], ["/kanaly", "Kanály"], ["/jak-to-funguje", "Jak to funguje"]] },
  { name: "Pomoc", links: [["/proc", "Proč a kontakt"], ["/proc", "Nahlásit kartu"], ["/navrhy", "Navrhnout vylepšení"], ["/navrhy", "Navrhnout streamera"], ["/soukromi", "Soukromí a cookies"]] },
];

export async function SiteFooter() {
  await connection(); // read the addresses at run time, not at build time
  const github = web(process.env.GITHUB_URL);
  const support = web(process.env.SUPPORT_URL);
  return (
    <footer className="mt-auto border-t text-muted-foreground">
      <FaceStrip />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2.5 font-heading text-xl font-bold text-foreground">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Logo className="size-8" />
            </span>
            Stream Linkos
          </Link>
          <p className="mt-4 max-w-xs">Odkazy z Kick chatu na jednom místě.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.name} aria-label={c.name}>
            <h2 className="mb-2 text-base font-semibold text-foreground">{c.name}</h2>
            <ul>
              {c.links.map(([href, label]) => (
                <li key={label}><Link href={href} className={LINK}>{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
        {(github || support) && (
          <nav aria-label="Projekt">
            <h2 className="mb-2 text-base font-semibold text-foreground">Projekt</h2>
            <ul>
              {github && (
                <>
                  <li><a href={github} {...OUT} className={LINK}><GithubIcon className="size-4" /> Kód na GitHubu</a></li>
                  <li><a href={`${github}/issues`} {...OUT} className={LINK}>Nahlásit chybu</a></li>
                  <li><a href={`${github}/blob/main/LICENSE`} {...OUT} className={LINK}>Licence MIT</a></li>
                </>
              )}
              {support && <li><a href={support} {...OUT} className={LINK}><Heart aria-hidden className="size-4 fill-current text-primary" /> Podpořit projekt</a></li>}
            </ul>
          </nav>
        )}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t px-4 py-5 text-sm sm:px-6">
        <p>© {new Date().getFullYear()} Stream Linkos. Neoficiální projekt, nepatří Kicku ani streamerům.</p>
        <a href="#" className={LINK}>Nahoru <ArrowUp aria-hidden className="size-4" /></a>
      </div>
    </footer>
  );
}
