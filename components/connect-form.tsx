"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/client";

/** The admin adds a streamer at once. Other people send a request. */
export function ConnectForm({ admin }: { admin: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState<{ text: string; bad: boolean }>({ text: "", bad: false });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const slug = new FormData(form).get("slug");
    setBusy(true);
    setNote({ text: "", bad: false });
    try {
      if (admin) return router.push(`/c/${(await postJson<{ slug: string }>("/api/channels", { slug })).slug}`);
      await postJson("/api/requests", { slug });
      form.reset();
      setNote({ text: "Díky! Kanál přidáme, až ho schválíme.", bad: false });
    } catch (err) {
      setNote({ text: (err as Error).message, bad: true });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-2">
      <label htmlFor="slug" className="block text-xl font-semibold">Přidat streamera</label>
      <div className="flex gap-2">
        <Input id="slug" name="slug" placeholder="Název kanálu na Kicku" required autoComplete="off" className="h-10 bg-card" />
        <Button type="submit" disabled={busy} className="h-10 px-5">
          {busy ? "Chvilku…" : admin ? "Přidat" : "Navrhnout"}
        </Button>
      </div>
      <p role={note.bad ? "alert" : "status"} className={`min-h-5 text-sm ${note.bad ? "text-destructive" : ""}`}>{note.text}</p>
    </form>
  );
}
