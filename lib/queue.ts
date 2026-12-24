import type { Card } from "./types";

/** Best rated first. With the same rating, the one that waits longer. */
export const queueOf = (cards: Card[]) =>
  cards.filter((c) => c.queuedAt).sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes) || a.queuedAt!.localeCompare(b.queuedAt!));
