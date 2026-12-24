import assert from "node:assert/strict";
import { test } from "node:test";
import { limiter, placeOf } from "../lib/limits";
import { makeVoterCookie, parseVoterCookie } from "../lib/voter";

test("an invented voter does not count", () => {
  assert.equal(parseVoterCookie(makeVoterCookie("abc")), "abc");
  for (const bad of [undefined, "", "abc", "abc.", "abc.xyz", makeVoterCookie("abc").replace("abc", "abd")]) assert.equal(parseVoterCookie(bad), undefined);
});

test("limits count each place alone, and one IPv6 block is one place", () => {
  const over = limiter(2, 60_000);
  assert.deepEqual([over("a"), over("a"), over("a"), over("b")], [false, false, true, false]);
  assert.equal(placeOf("2001:db8:1:2:aaaa::1"), placeOf("2001:db8:1:2:bbbb:1:2:3"));
  assert.notEqual(placeOf("2001:db8:1:2::1"), placeOf("2001:db8:1:3::1"));
  assert.equal(placeOf("1.2.3.4"), "1.2.3.4");
});
