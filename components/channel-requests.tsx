"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson, remove } from "@/lib/client";

/** For the admin: streamers that visitors asked for. */
export function ChannelRequests({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const run = (job: Promise<unknown>) => job.then(() => (setError(""), router.refresh()), (e: Error) => setError(e.message));
  return (
    <section aria-labelledby="navrhy" className="mt-6">
      <h2 id="navrhy" className="mb-3 text-xl font-semibold">Návrhy od lidí</h2>
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <ul className="divide-y rounded-xl border bg-card">
        {slugs.map((s) => (
          <li key={s} className="flex items-center gap-2 p-3">
            <a href={`https://kick.com/${s}`} target="_blank" rel="noopener noreferrer" className="mr-auto truncate font-medium hover:underline">{s}</a>
            <Button size="sm" onClick={() => run(postJson("/api/channels", { slug: s }))}>Přidat</Button>
            <Button size="sm" variant="ghost" onClick={() => run(remove(`/api/requests/${s}`))}>Zamítnout</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
