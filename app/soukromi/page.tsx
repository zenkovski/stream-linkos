import type { Metadata } from "next";
import { connection } from "next/server";
import { RevokeEmbeds } from "@/components/revoke-embeds";

export const metadata: Metadata = { title: "Soukromí | Stream Linkos" };

const RULES = [
  ["Co ukládáme", "Jméno na Kicku, čas zprávy, počet emoji a hlasy. U odkazu také to, kdo ho poslal, a kopii náhledu nebo obrázku. Text zpráv neukládáme."],
  ["Jak poznáme opakovanou zprávu", "Ze zprávy uděláme otisk. Zpátky z něj text přečíst nejde."],
  ["Jak dlouho", "Sbíráme jen během streamu. Jména, počty i hlasy smažeme do hodiny po jeho konci, vždy nejdéle po 24 hodinách. Po konci streamu smažeme i karty a obrázky. U skryté karty zůstane jen adresa odkazu, aby se nevrátila."],
  ["Líbí, nelíbí a Zobrazeno", "Hlas u karty patří k náhodnému číslu z cookie, ne ke jménu. Co máš zobrazené, ví jen tvůj prohlížeč. U streamera to vidí všichni."],
  ["Přehrávače", "Obsah z YouTube, TikToku, X, Instagramu nebo Imguru se načte, až s tím souhlasíš. Zeptáme se jednou na stránce kanálu. Ta služba pak vidí tvoji IP adresu a může použít svoje cookies. Souhlas jde kdykoli zrušit."],
  ["Kdo to vidí", "Karty a žebříček jsou veřejné. Data neprodáváme."],
  ["Jak to vypnout", "Napiš do chatu !nesleduj. Smažeme tvoje údaje a dál tě nesledujeme. Uložíme si jen to, že nechceš být sledovaný. Příkaz !sleduj to zase zapne."],
  ["Cookies", "Používáme jen nutné. Když hlasuješ, jedna cookie si pamatuje tvůj hlas, nejdéle rok. Streamer a správce mají cookie s přihlášením. Vzhled, zobrazené karty a souhlas s přehrávači drží jen tvůj prohlížeč. Reklamu tu nemáme a návštěvnost počítáme bez cookies, proto tu není cookie lišta."],
  ["IP adresa", "Držíme ji v paměti, dokud máš stránku otevřenou, a nejdéle hodinu kvůli ochraně proti robotům. Na disk ji neukládáme. Web chodí přes Cloudflare, který ji vidí také, aby web doručil a chránil."],
  ["Návštěvnost", "Počítáme, kolik lidí za den přišlo. Z IP adresy uděláme otisk, který v noci zahodíme. U návštěvy uložíme čas, odkud přišla (jen název webu), první stránku, počet stránek, jak dlouho trvala, zemi a druh zařízení. Bez jména, bez IP adresy a bez cookies. Vidí to jen správce a po 90 dnech to smažeme. Když máš v prohlížeči zapnuté Global Privacy Control, návštěvu nepočítáme."],
  ["Nápady", "Když nám pošleš nápad, uložíme jen jeho text a čas. Čte ho jen správce a po vyřízení ho smaže."],
  ["Proč to smíme", "Údaje z chatu zpracováváme kvůli oprávněnému zájmu: ukázat veřejné dění v chatu. Přehrávače běží na tvůj souhlas."],
  ["Tvoje práva", "Můžeš chtít svoje údaje vidět, opravit nebo smazat a můžeš být proti zpracování. Stížnost jde podat u Úřadu pro ochranu osobních údajů, uoou.gov.cz."],
  ["Odkaz, který sem nepatří", "Karty tvoří diváci, ne my. Porušuje odkaz zákon nebo tvoje práva? Napiš nám a kartu skryjeme."],
];

export default async function Privacy() {
  await connection(); // read the contact at run time
  const { CONTACT_NAME, CONTACT_EMAIL } = process.env;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="mb-8 text-5xl font-extrabold tracking-tight">Soukromí</h1>
      <dl>
        {CONTACT_EMAIL && (
          <div className="border-t py-5">
            <dt className="text-lg font-semibold">Kdo to provozuje</dt>
            <dd className="mt-1 text-muted-foreground">
              {CONTACT_NAME && `${CONTACT_NAME}. `}Soukromý nekomerční projekt. Napiš na{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline">{CONTACT_EMAIL}</a>.
            </dd>
          </div>
        )}
        {RULES.map(([q, a]) => (
          <div key={q} className="border-t py-5">
            <dt className="text-lg font-semibold">{q}</dt>
            <dd className="mt-1 text-muted-foreground">{a}</dd>
            {q === "Přehrávače" && <dd><RevokeEmbeds /></dd>}
          </div>
        ))}
      </dl>
    </main>
  );
}
