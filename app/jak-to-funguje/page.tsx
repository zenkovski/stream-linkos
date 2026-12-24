import type { Metadata } from "next";
import { Backdrop } from "@/components/backdrop";
import { GithubIcon } from "@/components/github-icon";
import { Lava } from "@/components/lava";
import { Hub } from "@/components/hub";
import { hasKeys } from "@/lib/kick";

export const metadata: Metadata = { title: "Jak to funguje | Stream Linkos" };
export const dynamic = "force-dynamic";

const STEPS = [
  ["Divák napíše do chatu", "Sbíráme jen během streamu, od začátku do konce."],
  ["Zpráva dorazí z Kicku", "Hned a s podpisem, takže poznáme falešnou."],
  ["Najdeme odkaz", "Stejné video poslané jinak poznáme jako jedno."],
  ["Spočítáme zprávu", "Počet, opakování a emoji. Text zahodíme."],
  ["Uvidíš výsledek", "Karta a žebříček se změní samy."],
];

export default function HowItWorks() {
  const github = process.env.GITHUB_URL?.startsWith("https://") ? process.env.GITHUB_URL : null;
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
      <Backdrop />
      <Lava />
      <h1 className="mx-auto max-w-4xl text-center text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">
        Z chatu na <span className="text-primary">obrazovku</span>
      </h1>
      {!hasKeys() && (
        <p className="mx-auto mt-8 max-w-2xl rounded-xl border border-primary bg-card p-4">
          Živý chat ještě není zapojený. Odkazy zatím přidává správce ručně.
        </p>
      )}
      <ol className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="rounded-2xl border bg-card p-5">
            <span className="font-heading text-4xl font-extrabold text-primary tabular-nums">{i + 1}</span>
            <h2 className="mt-4 text-lg leading-tight font-bold">{name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
      <h2 className="mt-24 mb-8 text-center text-4xl font-extrabold tracking-tight sm:text-5xl">
        Z čeho je to <span className="text-primary">postavené</span>
      </h2>
      <Hub />
      {github && (
        <section className="mt-24 flex flex-col items-center text-center">
          <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Projekt je <span className="text-primary">open source</span>
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">Celý kód je veřejný. Můžeš se podívat, jak to funguje, nebo si appku rozjet u sebe.</p>
          <a href={github} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex h-13 items-center gap-2.5 rounded-full bg-primary px-6 text-lg font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            <GithubIcon /> Kód na GitHubu
          </a>
        </section>
      )}
    </main>
  );
}
