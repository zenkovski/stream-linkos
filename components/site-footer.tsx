import Link from "next/link";
import { connection } from "next/server";
import { buttonVariants } from "@/components/ui/button";

export async function SiteFooter() {
  await connection(); // read SUPPORT_URL at run time, not at build time
  const support = process.env.SUPPORT_URL;
  return (
    <footer className="mt-auto border-t text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-6 sm:px-6">
        <Link href="/" className="font-semibold text-foreground">Stream Linkos</Link>
        <Link href="/jak-to-funguje" className="hover:text-foreground">Jak to funguje</Link>
        <Link href="/proc" className="hover:text-foreground">Proč a kontakt</Link>
        <Link href="/soukromi" className="hover:text-foreground">Soukromí</Link>
        <span>Neoficiální projekt. Nepatří Kicku.</span>
        {support?.startsWith("https://") && (
          <a href={support} target="_blank" rel="noopener noreferrer" className={`${buttonVariants()} sm:ml-auto`}>
            Podpořit projekt
          </a>
        )}
      </div>
    </footer>
  );
}
