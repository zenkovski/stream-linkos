"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { answered, onConsent, refuse, setConsent } from "@/lib/embed";

/** One question for the whole page. After an answer it does not come back. */
export function AskConsent() {
  const done = useSyncExternalStore(onConsent, answered, () => true);
  if (done) return null;
  return (
    <section aria-labelledby="souhlas" className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-primary/50 bg-card p-4 sm:p-5">
      <div className="min-w-0 flex-1 basis-80">
        <h2 id="souhlas" className="text-lg font-semibold">Ukázat obrázky a videa z jiných webů?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pošle je přímo Imgur, YouTube, TikTok, X nebo Instagram. Uvidí tvoji IP adresu a můžou použít svoje cookies. Volbu si zapamatujeme a změníš ji na stránce <a href="/soukromi" className="underline">Soukromí</a>.
        </p>
      </div>
      <div className="flex gap-2">
        <Button size="lg" onClick={() => setConsent(true)}>Ano, ukázat</Button>
        <Button size="lg" variant="outline" onClick={refuse}>Ne</Button>
      </div>
    </section>
  );
}
