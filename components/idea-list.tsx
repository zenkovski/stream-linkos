"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { remove } from "@/lib/client";

/** For the admin: ideas from visitors, the newest first. */
export function IdeaList({ ideas }: { ideas: { id: string; text: string; when: string }[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <ul className="divide-y rounded-xl border bg-card">
        {ideas.map((i) => (
          <li key={i.id} className="flex items-start gap-3 p-4">
            <div className="mr-auto min-w-0">
              <p className="break-words whitespace-pre-wrap">{i.text}</p>
              <p className="mt-1 text-sm text-muted-foreground">{i.when}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => remove(`/api/ideas/${i.id}`).then(() => (setError(""), router.refresh()), (e: Error) => setError(e.message))}>Vyřízeno</Button>
          </li>
        ))}
      </ul>
    </>
  );
}
