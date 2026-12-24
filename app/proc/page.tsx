import { Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { GithubIcon } from "@/components/github-icon";

export const metadata: Metadata = { title: "Proč | Stream Linkos", description: "Proč Stream Linkos vznikl a kdo za ním stojí." };

const PROFILE = "https://github.com/zenkovski";
const BIG = "inline-flex h-13 items-center gap-2.5 rounded-full px-6 text-lg font-semibold transition-colors";

export default async function Why() {
  await connection(); // read the contact at run time
  const email = process.env.CONTACT_EMAIL;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="max-w-4xl text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">
        Baví mě stavět nejen zbytečné, ale{" "}
        <span className="whitespace-nowrap">i <span className="text-primary">užitečné</span></span> <span className="text-primary">systémy</span>
      </h1>
      <div className="mt-8 max-w-2xl space-y-4 text-lg text-foreground/85">
        <p>Chat posílá na streamu odkazy pořád dokola. Streamer je nestíhá otevírat a za chvíli jsou pryč.</p>
        <p>Stream Linkos je posbírá na jedno místo. Je to vychytávka pro chat, ale hlavně pro streamery. Je zdarma a kód je veřejný.</p>
        <p>Některé věci stavím hlavně pro radost, třeba tuhle. Jiné běží naostro a lidem každý den šetří práci.</p>
      </div>

      <section id="kontakt" aria-labelledby="napis" className="glass mt-20 scroll-mt-24 rounded-3xl p-6 sm:p-10">
        <h2 id="napis" className="text-4xl font-extrabold tracking-tight">Chceš něco na míru?</h2>
        <p className="mt-3 max-w-xl text-lg text-foreground/85">Pro stream, firmu nebo jen tak. Napiš mi, co potřebuješ. Co už mám za sebou, najdeš na GitHubu.</p>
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
