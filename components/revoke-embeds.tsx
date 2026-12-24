"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { setConsent } from "@/lib/embed";

export function RevokeEmbeds() {
  const [done, setDone] = useState(false);
  return (
    <Button variant="outline" className="mt-3" onClick={() => { setConsent(false); setDone(true); }}>
      {done ? "Hotovo, příště se zeptáme" : "Zrušit souhlas s přehrávači"}
    </Button>
  );
}
