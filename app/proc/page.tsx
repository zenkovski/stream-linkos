import { ArrowUpRight, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { GithubIcon } from "@/components/github-icon";

export const metadata: Metadata = { title: "Proč | Stream Linkos", description: "Proč Stream Linkos vznikl a kdo za ním stojí." };

const PROFILE = "https://github.com/zenkovski";
const WORK = [
  ["NezmešCALL", "Asistent, který firmám bere telefony, když nemůžou.", "https://nezmescall.cz"],
  ["Paper to menu", "Z fotky nebo hlasu je hotové polední menu na A4.", "https://paper-to-menu.vercel.app"],
  ["Kontrola faktur", "AI fakturu přečte, o výsledku rozhodne kód. Zkus ho nachytat.", "https://kontrola-faktur.web-ukazka.pages.dev"],
  ["Office agent", "Odpovídá zákazníkům na e-maily. Peníze schvaluje člověk.", "https://office-agent.web-ukazka.pages.dev"],
];
const BIG = "inline-flex h-13 items-center gap-2.5 rounded-full px-6 text-lg font-semibold transition-colors";

export default async function Why() {
  await connection(); // read the contact at run time
  const email = process.env.CONTACT_EMAIL;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="max-w-4xl text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">
        Baví mě stavět zbytečné, ale <span className="text-primary">užitečné věci</span>
      </h1>
      <div className="mt-8 max-w-2xl space-y-4 text-lg text-foreground/85">
        <p>Chat posílá na streamu odkazy pořád dokola. Streamer je nestíhá otevírat a za chvíli jsou pryč.</p>
        <p>Stream Linkos je posbírá na jedno místo. Je to vychytávka pro chat, ale hlavně pro streamery. Je zdarma a kód je veřejný.</p>
      </div>

      <section aria-labelledby="prace" className="mt-20">
        <h2 id="prace" className="text-4xl font-extrabold tracking-tight">Co dalšího jsem postavil</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {WORK.map(([name, text, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="group flex h-full items-start justify-between gap-4 rounded-2xl border bg-card p-5 transition-colors hover:border-primary">
                <span>
                  <span className="font-heading text-xl font-bold">{name}</span>
                  <span className="mt-1 block text-muted-foreground">{text}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-6 shrink-0 text-muted-foreground group-hover:text-primary" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="kontakt" aria-labelledby="napis" className="glass mt-20 scroll-mt-24 rounded-3xl p-6 sm:p-10">
        <h2 id="napis" className="text-4xl font-extrabold tracking-tight">Chceš něco na míru?</h2>
        <p className="mt-3 max-w-xl text-lg text-foreground/85">Pro stream, firmu nebo jen tak. Napiš mi, co potřebuješ.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {email && (
            <a href={`mailto:${email}`} className={`${BIG} bg-primary text-primary-foreground hover:bg-primary/85`}>
              <Mail aria-hidden className="size-5" /> {email}
            </a>
          )}
          <a href={PROFILE} target="_blank" rel="noopener noreferrer" className={`${BIG} border bg-card hover:border-primary`}>
            <GithubIcon /> Můj GitHub
          </a>
        </div>
      </section>

      <p className="mt-8 text-muted-foreground">
        Vadí ti nějaká karta? Pošli název kanálu a její číslo, skryjeme ji. Co s údaji děláme, je na stránce <Link href="/soukromi" className="text-foreground underline">Soukromí</Link>.
      </p>
    </main>
  );
}
