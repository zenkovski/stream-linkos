# Jak to vznikalo

Co se kdy změnilo a proč. O tom, co appka umí, rozhoduju já. Kód píše Claude Code.

## 24. 12. 2026: první verze
- **Nápad.** Chat posílá na streamu odkazy pořád dokola. Streamer je nestíhá otevírat a za chvíli jsou pryč.
- **Připojení ke Kicku.** První pokus četl chat neoficiální cestou. Kick ji zablokoval a jeho podmínky ji zakazují. Neobcházel jsem to a přešel jsem na oficiální API s podepsanými zprávami.
- **Méně dat.** První verze ukládala i text zpráv. Než šla appka ven, texty zmizely a zůstaly jen počty. Jména se po streamu mažou.
- **Vlastní server.** Appka běží v Dockeru, s pevným stropem paměti a výkonu, aby nebrzdila nic vedle.
- **Hlasy.** Skript si mohl vymýšlet cookies a hlasovat donekonečna. Cookie je teď podepsaná.

## 24. 12. 2026: kontrola bezpečnosti
- Jedna schválně rozbitá stránka v chatu dokázala zaseknout celý server. Čtení náhledů je teď rychlé i u ní.
- Zprávy z Kicku mají strop podle skutečné velikosti, ne podle toho, co o sobě tvrdí.
- Web posílá bezpečnostní hlavičky.

## 24. a 25. 12. 2026: skutečný chat
Se skutečnými kanály se ukázalo, co chybí:
- **Náhledy.** Některé weby server nepustí. Karta má aspoň ikonu, název a adresu. Imgur se načte přímo v prohlížeči diváka, ale až po souhlasu.
- **Boti.** Zprávy známých botů se nepočítají a jejich stará data se smazala.
- **Žebříček chatu.** Řadí se rovnou v prohlížeči. Stará adresa a starý příkaz pořád fungují.
- **Nápady a správa.** Kdokoli může poslat nápad. Správce má jednu stránku, kterou nikdo jiný nevidí.
- **Návštěvnost bez cookies.** Neukládá se IP adresa a po 90 dnech se data smažou.

## Co ještě není
- Okénko do OBS a souhrn po streamu.
- Obrázky v README ukazují starší logo.
