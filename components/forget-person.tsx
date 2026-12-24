"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { remove } from "@/lib/client";

/** Admin only: deletes one person's data and stops to track them. */
export function ForgetPerson({ slug, user }: { slug: string; user: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState("");
  if (!ask)
    return (
      <Button size="sm" variant="ghost" className="ml-1" aria-label={`Nesledovat: ${user}`} onClick={() => setAsk(true)}>
        Nesledovat
      </Button>
    );
  return (
    <span className="ml-1 inline-flex items-center gap-1">
      <Button
        size="sm"
        variant="destructive"
        onClick={() =>
          remove(`/api/channels/${slug}/people/${encodeURIComponent(user)}`)
            .then(() => router.refresh())
            .catch((e: Error) => setError(e.message))
        }
      >
        Opravdu smazat
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setAsk(false)}>Zpět</Button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </span>
  );
}
