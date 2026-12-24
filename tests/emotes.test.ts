import assert from "node:assert/strict";
import { test } from "node:test";
import { countEmotes } from "../lib/emotes";

test("counts Kick emotes and emoji", () => {
  assert.equal(countEmotes("[emote:37226:KEKW][emote:1:a] ahoj 😂😂"), 4);
  assert.equal(countEmotes("❤️ 👍🏽 👨‍👩‍👧 🇨🇿"), 4);
  assert.equal(countEmotes("123 # ahoj!"), 0);
});
