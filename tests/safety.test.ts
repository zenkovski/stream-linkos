import assert from "node:assert/strict";
import { test } from "node:test";
import { readText } from "../lib/limits";
import { parseOg } from "../lib/preview";

const base = "https://a.cz/x";
const time = (html: string) => {
  const start = performance.now();
  parseOg(html, base);
  return performance.now() - start;
};

test("a broken page of 1 MB does not stop the server", () => {
  const q = ["<meta ", "<title ", "<meta name ", "<meta content=\"", "<meta property=og:title content='", "<meta>", "<title>", "&amp", "<", " "];
  for (const part of q) {
    const ms = time(part.repeat(Math.floor(1_000_000 / part.length)));
    assert.ok(ms < 1000, `${JSON.stringify(part)}: ${Math.round(ms)} ms`);
  }
  for (const [start, part] of [["<meta name", " "], ["<meta content", " "], ["<meta ", "content=\""], ["<meta ", "name="], ["<title>", "&a"]]) {
    const ms = time(start + part.repeat(Math.floor(1_000_000 / part.length)) + ">");
    assert.ok(ms < 1000, `${JSON.stringify(start + part)}: ${Math.round(ms)} ms`);
  }
});

test("normal previews stay the same", () => {
  assert.deepEqual(parseOg(`<TITLE lang="cs">Nadpis &amp; dal&#353;&#xED;</TITLE><META content='Popis' name="description"><meta property="og:image" content="/a.png">`, base), {
    title: "Nadpis & další",
    description: "Popis",
    author: "a.cz",
    image: "https://a.cz/a.png",
  });
  const p = parseOg(`<title>ne</title><meta property="og:title" content="Ano"><meta property="og:title" content="Druhý"><meta property=og:site_name content="Web"><meta name="twitter:image" content="https://b.cz/i.jpg">`, base);
  assert.deepEqual([p.title, p.author, p.image], ["Ano", "Web", "https://b.cz/i.jpg"]);
  assert.equal(parseOg("<title>bez konce", base).title, "bez konce");
  assert.equal(parseOg("nic", base).title, undefined);
});

test("counts the real size of a body", async () => {
  const post = (body: BodyInit) => new Request("http://a/", { method: "POST", body, duplex: "half" } as RequestInit);
  const parts = (n: number) => new ReadableStream({ start(c) { for (let i = 0; i < n; i++) c.enqueue(new Uint8Array(10).fill(97)); c.close(); } });
  assert.equal(await readText(post("příliš žluťoučký 😂"), 100), "příliš žluťoučký 😂");
  assert.equal(await readText(post(parts(10)), 100), "a".repeat(100));
  assert.equal(await readText(post(parts(11)), 100), null);
  assert.equal(await readText(new Request("http://a/", { method: "POST" }), 100), "");
});

test("the voter cookie does not depend only on the admin password", async () => {
  const { makeVoterCookie, parseVoterCookie } = await import("../lib/voter");
  const { createHmac } = await import("node:crypto");
  const old = { ...process.env };
  try {
    delete process.env.KICK_CLIENT_SECRET;
    process.env.ADMIN_PASSWORD = "test-password";
    const made = makeVoterCookie("v1");
    assert.equal(parseVoterCookie(made), "v1");
    assert.notEqual(made, `v1.${createHmac("sha256", "undefined:test-password").update("voter:v1").digest("base64url")}`);
  } finally {
    process.env = old;
  }
});
