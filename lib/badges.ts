import type { Boar } from "./types";

const RULES = [
  ["Nejukecanější", "Nejvíc zpráv", "messages", 10],
  ["Papoušek", "Nejvíc opakuje stejnou zprávu", "repeats", 5],
  ["Emoji mašina", "Nejvíc emoji", "emotes", 10],
] as const;
export type Badge = { name: string; why: string };

/** Fun badges from the chat of this stream. Each one has a single winner. A tie means nobody gets it. */
export function badgesOf(boars: Boar[], links: Map<string, unknown[]>, first: string | null): Map<string, Badge[]> {
  const out = new Map<string, Badge[]>();
  const give = (key: string | null, name: string, why: string) => key && out.set(key, [...(out.get(key) ?? []), { name, why }]);
  const best = (rows: [string, number][], min: number) => {
    const [a, b] = rows.sort((x, y) => y[1] - x[1]);
    return a && a[1] >= min && a[1] !== b?.[1] ? a[0] : null;
  };
  for (const [name, why, key, min] of RULES) give(best(boars.map((b) => [b.userKey, b[key]]), min), name, why);
  give(best([...links].map(([k, l]) => [k, l.length]), 2), "Lovec odkazů", "Nejvíc různých odkazů");
  give(first, "První odkaz", "První odkaz streamu");
  return out;
}
