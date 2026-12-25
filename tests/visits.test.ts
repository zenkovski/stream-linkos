import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

process.env.DATABASE_URL = `file:${path.join(mkdtempSync(path.join(tmpdir(), "linkos-")), "test.db").replaceAll("\\", "/")}`;

test("names of sources, devices and times", async () => {
  const { sourceName, deviceOf, isBot } = await import("../lib/site-stats");
  const { time } = await import("../lib/format");
  const { axisTop } = await import("../components/visits-chart");
  assert.equal(sourceName("l.facebook.com"), "Facebook");
  assert.equal(sourceName("www.google.cz"), "Google");
  assert.equal(sourceName("com.discord"), "Discord");
  assert.equal(sourceName("netflix.com"), "netflix.com"); // not X
  assert.equal(sourceName(""), "Přímo");
  assert.equal(sourceName(undefined), "Přímo");
  assert.equal(sourceName("<b>x</b>".repeat(50)).length <= 40, true);
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Mobile"), "Mobil");
  assert.equal(deviceOf("Mozilla/5.0 (Windows NT 10.0)"), "Počítač");
  assert.equal(isBot("Googlebot/2.1"), true);
  assert.deepEqual([45, 60, 200, 3900, 7200].map(time), ["45 s", "1 min", "3 min 20 s", "1 h 5 min", "2 h"]);
  assert.deepEqual([0, 1, 7, 9, 23, 130].map(axisTop), [2, 2, 8, 10, 40, 200]);
});

test("one visit: more pages, real time only, and the report", async () => {
  execSync("npx prisma migrate deploy", { stdio: "ignore" });
  const { db } = await import("../lib/db");
  const { startVisit, continueVisit, knownPage, flush } = await import("../lib/site-stats");
  const { report } = await import("../lib/site-report");
  await db.channel.create({ data: { slug: "aaa" } });
  assert.equal(await knownPage("/c/aaa/chat"), "/c/aaa/chat");
  assert.equal(await knownPage("/c/nobody"), null);
  assert.equal(await knownPage("/sprava"), null);

  const id = startVisit("/", "t.co", "1.2.3.4", "Mozilla Windows", "CZ");
  assert.equal(startVisit("/kanaly", "", "1.2.3.4", "Mozilla Windows", "CZ"), id); // a reload is not a new visit
  assert.notEqual(startVisit("/", "", "5.6.7.8", "Mozilla iPhone", null), id);
  await continueVisit(id, "/kanaly", false, 9999); // a lie: almost no time passed
  await continueVisit("invented", "/", true, 30);
  await flush();
  const saved = await db.siteVisit.findUniqueOrThrow({ where: { id } });
  assert.equal(saved.source, "X");
  assert.equal(saved.pages, 2);
  assert.equal(saved.seconds <= 3, true);
  assert.equal(JSON.stringify(await db.siteVisit.findMany()).includes("1.2.3.4"), false);

  const r = await report(7);
  assert.equal(r.now.visits, 2);
  assert.equal(r.online, 2);
  assert.equal(r.line.length, 7);
  assert.equal(r.line.at(-1)!.visits, 2);
  assert.deepEqual(r.sources.map((s) => s.name).sort(), ["Přímo", "X"]);
  const today = (await report(1)).line;
  assert.equal(today.length <= 24 && today.length >= 2, true);
  assert.equal(today.reduce((n, p) => n + p.visits, 0), 2);
  await db.$disconnect();
});
