# Stream Linkos

[English](README.md)

Odkazy z Kick chatu jako karty na jednom místě. K tomu žebříček lidí, kteří v chatu píšou nejvíc.

Živá verze: https://stream-linkos.fun

Neoficiální projekt. Nepatří Kicku.

![Odkazy z chatu jako karty](docs/odkazy.jpg)

![Žebříček chatu se stupni vítězů](docs/chateri.jpg)

![Úvodní stránka se seznamem kanálů](docs/uvod.jpg)

Lidé na obrázcích jsou vymyšlení.

## Rozjet na svém počítači
Potřebuješ [Docker](https://www.docker.com/).

1. Stáhni projekt a otevři jeho složku v terminálu.
2. Zkopíruj `.env.example` do `.env`. Pro první vyzkoušení nech hodnoty prázdné.
3. Spusť `docker compose up -d --build`.
4. Otevři http://localhost:3000 a přidej kanál.

Bez klíčů se odkazy přidávají ručně. Ukázková data: `docker compose exec linkdrop npm run demo`, potom otevři `/c/_ukazka`.

## Připojit živý chat
Každý používá vlastní klíče. Nikdy je nedávej na GitHub, patří jen do `.env`.

1. Dej appku na server s veřejnou https adresou. Kick neumí poslat zprávy na localhost.
2. Založ si Kick App na https://kick.com/settings/developer. Potřebuje práva číst kanál a odebírat události.
3. V Kick App zapni webhooky a vyplň adresu `https://tvoje-adresa/api/kick/webhook`.
4. V `.env` vyplň `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` a `ADMIN_PASSWORD`. Heslo si vymysli dlouhé.
5. Spusť znovu `docker compose up -d`.
6. Přihlas se na `/admin`. Jméno může být jakékoli, heslo je `ADMIN_PASSWORD`.
7. Na stránce kanálu zapni chat.

## Přidat streamera
Přihlášený správce přidá kanál na úvodní stránce nebo na stránce Kanály. Ostatní ho tam můžou jen navrhnout. Návrhy pak správce vidí na stránce Kanály a schválí je, nebo zamítne.

## Fronta na stream
Správce zkopíruje na stránce `/sprava` v části Kanály „Odkaz pro streamera“ a pošle ho streamerovi. Kdo ho otevře, má režim streamera. U karet pak vidí tlačítko Fronta a nahoře Pustit další. První jde karta s nejlepším hodnocením. Diváci frontu vidí, ale nemění ji.

## Nastavení v `.env`
| Název | K čemu je |
|---|---|
| `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` | klíče tvojí Kick App |
| `ADMIN_PASSWORD` | heslo správce, na internetu povinné |
| `CONTACT_NAME`, `CONTACT_EMAIL` | kontakt na stránkách Proč a Soukromí |
| `SUPPORT_URL` | srdíčko a tlačítko na podporu |
| `GITHUB_URL` | tlačítko GitHub |

## Soukromí
Appka sbírá data jen během streamu. Text zpráv neukládá, jen počty. Jména, karty a obrázky smaže půl hodiny po konci streamu, jména nejpozději do 24 hodin. Kdo v chatu napíše `!nesleduj`, toho smaže a dál nesleduje. Za svou kopii a její data odpovídáš ty.

## Ochrana proti spamu
Z chatu bere od jednoho člověka nejvýš 5 odkazů za 10 minut a stejný odkaz jen jednou. Celý kanál může mít 40 nových karet za 10 minut. Známé nebezpečné weby přeskočí. Hlasy, návrhy a přihlášení mají limit na jednu adresu. Před appku dej vlastní proxy, která přepíše hlavičku `X-Forwarded-For`, jinak limity nepoznají návštěvníky od sebe.

Stránka `app/proc` je o autorovi. Ve své kopii si ji přepiš.

## Vývoj
Zkopíruj `.env.example` do `.env`, potom `npm install` a `npm run dev`. Kontroly: `npm test`, `npm run typecheck`, `npm run lint`.

Docker a vývoj používají stejný port, nespouštěj je naráz.

## Jak to vznikalo
Příběh a rozhodnutí jsou v [HISTORY.cs.md](HISTORY.cs.md).

## Licence
MIT, viz [LICENSE](LICENSE).
