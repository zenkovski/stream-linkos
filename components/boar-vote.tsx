"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client";

export function BoarVote({ slug, username, mine }: { slug: string; username: string; mine: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <Button
        size="sm"
        variant={mine ? "default" : "outline"}
        aria-pressed={mine}
        aria-label={`Hlasovat: ${username}`}
        onClick={() =>
          postJson(`/api/channels/${slug}/boar-vote`, { username })
            .then(() => router.refresh())
            .catch((e: Error) => setError(e.message))
        }
      >
        {mine ? "Můj hlas" : "Hlasovat"}
      </Button>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </>
  );
}
