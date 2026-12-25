"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client";

export function IdeaForm() {
  const [note, setNote] = useState<{ text: string; bad: boolean }>({ text: "", bad: false });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setNote({ text: "", bad: false });
    try {
      await postJson("/api/ideas", { text: new FormData(form).get("text") });
      form.reset();
      setNote({ text: "Díky! Nápad dorazil.", bad: false });
    } catch (err) {
      setNote({ text: (err as Error).message, bad: true });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="text" className="block text-xl font-semibold">Co přidat nebo změnit</label>
      <textarea id="text" name="text" required minLength={5} maxLength={1000} rows={6} placeholder="Třeba: chci upozornění, když začne stream." className="block w-full rounded-xl border border-input bg-card p-4 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
      <Button type="submit" disabled={busy} className="h-10 px-5">{busy ? "Chvilku…" : "Odeslat nápad"}</Button>
      <p role={note.bad ? "alert" : "status"} className={`min-h-5 text-sm ${note.bad ? "text-destructive" : ""}`}>{note.text}</p>
    </form>
  );
}
