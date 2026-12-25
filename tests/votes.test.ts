import assert from "node:assert/strict";
import { test } from "node:test";
import { embedFor } from "../lib/embed";
import { normalizeUrl } from "../lib/links";
import { isStreamerKey, streamerKey } from "../lib/streamer";

test("each platform gets its official player", () => {
  const src = (raw: string) => {
    const l = normalizeUrl(raw)!;
    return embedFor(l.platform, l.url)?.src ?? null;
  };
  assert.match(src("https://youtu.be/jNQXAC9IVRw?t=3")!, /^https:\/\/www\.youtube-nocookie\.com\/embed\/jNQXAC9IVRw\?/);
  assert.match(src("https://www.tiktok.com/@a/video/6718335390845095173?x=1")!, /^https:\/\/www\.tiktok\.com\/player\/v1\/6718335390845095173\?/);
  assert.match(src("https://twitter.com/jack/status/20")!, /Tweet\.html\?id=20&/);
  assert.equal(src("https://instagram.com/reels/CUbHfhpswxt/?igsh=1"), "https://www.instagram.com/reel/CUbHfhpswxt/embed/");
  assert.equal(src("https://example.com/video/123"), null);
  assert.equal(src("https://x.com/jack"), null);
});

test("the streamer link works only for its own channel and changes with the password", () => {
  delete process.env.ADMIN_PASSWORD;
  delete process.env.KICK_CLIENT_SECRET;
  assert.equal(streamerKey("restt"), null);
  assert.equal(isStreamerKey("restt", ""), false);
  process.env.ADMIN_PASSWORD = "a";
  const key = streamerKey("restt");
  assert.equal(isStreamerKey("restt", key), true);
  assert.equal(isStreamerKey("jiny", key), false);
  process.env.ADMIN_PASSWORD = "b";
  assert.equal(isStreamerKey("restt", key), false);
});

test("profiles open in the official window, other pages do not", async () => {
  const src = (raw: string) => {
    const l = normalizeUrl(raw)!;
    return embedFor(l.platform, l.url)?.src;
  };
  assert.equal(src("https://instagram.com/some.name?igsh=abc"), "https://www.instagram.com/some.name/embed/");
  assert.equal(src("https://www.tiktok.com/@some.one?lang=cs"), "https://www.tiktok.com/embed/@some.one");
  assert.equal(src("https://www.instagram.com/explore"), undefined);
  assert.equal(src("https://www.tiktok.com/foryou"), undefined);
  assert.equal(src("https://www.instagram.com/reel/abc123/"), "https://www.instagram.com/reel/abc123/embed/");
});
