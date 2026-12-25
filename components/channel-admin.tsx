"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson, remove } from "@/lib/client";

type Item = { slug: string; active: boolean; live: boolean; streamerLink: string | null };

/** For the admin: starts or stops the chat of a channel, and copies the private link for its streamer. */
export function ChannelAdmin({ channels, canSwitch }: { channels: Item[]; canSwitch: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  async function toggle(c: Item) {
    setBusy(c.slug);
    setNote("");
    await (c.active ? remove(`/api/channels/${c.slug}`) : postJson("/api/channels", { slug: c.slug })).then(() => router.refresh(), (e: Error) => setNote(e.message));
    setBusy("");
  }
  const copy = (c: Item) => navigator.clipboard.writeText(location.origin + c.streamerLink).then(() => setNote(`Odkaz pro ${c.slug} je zkopírovaný. Pošli ho jen tomu streamerovi.`), () => setNote("Kopírování nejde."));
  return (
    <>
      <p role="status" className="text-sm text-muted-foreground not-empty:mb-2">{note}</p>
      <ul className="divide-y rounded-xl border bg-card">
        {channels.map((c) => (
          <li key={c.slug} className="flex flex-wrap items-center gap-2 p-3">
            <span className="mr-auto">
              <a href={`/c/${c.slug}`} className="font-medium hover:underline">{c.slug}</a>
              <span className="ml-2 text-sm text-muted-foreground">{!c.active ? "chat odpojený" : c.live ? "živě" : "čeká na stream"}</span>
            </span>
            {c.streamerLink && <Button size="sm" variant="ghost" onClick={() => copy(c)}><Copy /> Odkaz pro streamera</Button>}
            {canSwitch && <Button size="sm" variant={c.active ? "outline" : "default"} disabled={busy === c.slug} onClick={() => toggle(c)}>{c.active ? "Odpojit chat" : "Připojit chat"}</Button>}
          </li>
        ))}
      </ul>
    </>
  );
}
