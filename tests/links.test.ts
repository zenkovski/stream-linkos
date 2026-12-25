import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSlug } from "../lib/kick";
import { domainMatches, extractUrls, isShortLink, normalizeUrl } from "../lib/links";
import { parseOg } from "../lib/preview";
import { isPublicIp, safeFetch } from "../lib/safe-fetch";

const same = (...urls: string[]) => assert.equal(new Set(urls.map((u) => normalizeUrl(u)?.hash)).size, 1, urls.join(" | "));

test("finds links in chat text", () => {
  assert.deepEqual(extractUrls("koukej (https://youtu.be/dQw4w9WgXcQ), super!"), ["https://youtu.be/dQw4w9WgXcQ"]);
  assert.deepEqual(extractUrls("x.com/jack/status/20 a www.tiktok.com/@a/video/1"), ["https://x.com/jack/status/20", "https://www.tiktok.com/@a/video/1"]);
  assert.deepEqual(extractUrls("fox.com/a me@x.com/ ahoj.jak [emote:1:x] 1.5"), []);
  assert.deepEqual(extractUrls("https://a.cz/x https://a.cz/x"), ["https://a.cz/x"]);
});

test("same content gives the same card", () => {
  same("https://youtu.be/dQw4w9WgXcQ?t=5", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&utm_source=a", "https://m.youtube.com/shorts/dQw4w9WgXcQ");
  same("https://twitter.com/jack/status/20?s=20", "https://x.com/jack/status/20/photo/1", "https://x.com/i/status/20");
  same("https://www.tiktok.com/@a/video/123?is_from_webapp=1", "https://m.tiktok.com/@a/video/123");
  same("https://www.instagram.com/reel/AbC/?igsh=x", "https://instagram.com/user/reels/AbC");
  same("https://www.seznam.cz/a/?utm_medium=x&b=1#top", "http://seznam.cz/a/?b=1");
});

test("different content stays different", () => {
  assert.notEqual(normalizeUrl("https://a.cz/?s=pes")?.hash, normalizeUrl("https://a.cz/?s=kocka")?.hash);
  assert.notEqual(normalizeUrl("https://instagram.com/p/AbC")?.hash, normalizeUrl("https://instagram.com/p/abc")?.hash);
  for (const bad of ["javascript:alert(1)", "http://127.0.0.1/", "http://localhost/", "http://[::1]/"]) assert.equal(normalizeUrl(bad), null, bad);
});

test("helpers", () => {
  assert.equal(parseSlug("https://kick.com/Restt?x=1"), "restt");
  assert.equal(parseSlug("../admin"), null);
  assert.ok(isShortLink("https://vm.tiktok.com/ZM1/"));
  assert.ok(domainMatches("clips.kick.com", ["kick.com"]) && !domainMatches("notkick.com", ["kick.com"]));
  const og = parseOg(`<meta content="Tom &amp; Jerry" property="og:title"><meta property="og:image" content="/a.jpg">`, "https://a.cz/x");
  assert.deepEqual([og.title, og.image], ["Tom & Jerry", "https://a.cz/a.jpg"]);
});

test("never opens private addresses", async () => {
  for (const ip of ["127.0.0.1", "10.1.1.1", "192.168.0.1", "169.254.169.254", "::1", "::ffff:127.0.0.1", "fd00::1"]) assert.ok(!isPublicIp(ip), ip);
  assert.ok(isPublicIp("8.8.8.8") && isPublicIp("2606:4700::1111"));
  for (const url of ["http://127.0.0.1/", "http://[::1]/", "http://2130706433/", "http://localhost/", "http://localtest.me/", "https://a.cz:8080/"])
    await assert.rejects(safeFetch(url), url);
});

test("a common page says what it is about", async () => {
  const { parseOg } = await import("../lib/preview");
  const p = parseOg('<title>Hra</title><meta name="description" content="Popis &amp; ceny">', "https://www.example.com/a");
  assert.deepEqual([p.title, p.description, p.author], ["Hra", "Popis & ceny", "example.com"]);
});

test("a title from the address, when a site does not let us in", async () => {
  const { titleFromUrl } = await import("../lib/preview");
  assert.equal(titleFromUrl("https://tiermaker.com/create/ultimate-christmas-song-tier-list-20-757719"), "Ultimate christmas song tier list");
  for (const u of ["https://imgur.com/a/ciDPj4O", "https://cs2tracker.gg/stats/hrac123", "https://a.cz"]) assert.equal(titleFromUrl(u), undefined, u);
});

test("knows pictures", () => {
  for (const u of ["https://prnt.sc/AbC123", "https://i.imgur.com/a1B2c3D.jpeg", "https://a.cz/screen.PNG?w=5", "https://cdn.discordapp.com/attachments/1/2/image.png?ex=1&is=2&hm=3"])
    assert.equal(normalizeUrl(u)?.platform, "image", u);
  for (const u of ["https://imgur.com/", "https://a.cz/png", "https://notprnt.sc/abc"]) assert.equal(normalizeUrl(u)?.platform, "other", u);
  same("https://cdn.discordapp.com/attachments/1/2/image.png?ex=1&hm=3", "https://media.discordapp.net/attachments/1/2/image.png?ex=9&width=5");
});
