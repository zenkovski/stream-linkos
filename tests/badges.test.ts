import assert from "node:assert/strict";
import { test } from "node:test";
import { badgesOf } from "../lib/badges";
import { queueOf } from "../lib/queue";
import type { Card } from "../lib/types";

const boar = (userKey: string, messages: number, repeats: number, emotes: number) => ({ userKey, username: userKey, messages, repeats, emotes, votes: 0 });

test("a badge has one winner, a tie or a small number has none", () => {
  const b = badgesOf([boar("eva", 20, 6, 3), boar("jan", 12, 6, 2)], new Map([["jan", [1, 2]], ["eva", [1]]]), "eva");
  assert.deepEqual(b.get("eva")!.map((x) => x.name), ["Nejukecanější", "První odkaz"]);
  assert.deepEqual(b.get("jan")!.map((x) => x.name), ["Lovec odkazů"]);
  assert.equal(badgesOf([], new Map(), null).size, 0);
});

test("the queue starts with the best card, then the one that waits longer", () => {
  const card = (number: number, likes: number, dislikes: number, queuedAt: string | null) => ({ number, likes, dislikes, queuedAt }) as Card;
  const q = queueOf([card(1, 1, 0, "2026-01-02"), card(2, 9, 0, null), card(3, 5, 1, "2026-01-03"), card(4, 1, 0, "2026-01-01")]);
  assert.deepEqual(q.map((c) => c.number), [3, 4, 1]);
});
