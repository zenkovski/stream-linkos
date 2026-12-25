import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

process.env.DATABASE_URL = `file:${path.join(mkdtempSync(path.join(tmpdir(), "linkos-")), "test.db").replaceAll("\\", "/")}`;

test("checks the signature, age and body of a webhook", async () => {
  const { checkSignature } = await import("../lib/kick");
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const make = (time: string, body: string) =>
    new Headers({
      "kick-event-message-id": "m1",
      "kick-event-message-timestamp": time,
      "kick-event-signature": sign("RSA-SHA256", Buffer.from(`m1.${time}.${body}`), privateKey).toString("base64"),
    });
  const now = new Date().toISOString();
  assert.equal(checkSignature(pem, make(now, "a"), "a"), true);
  assert.equal(checkSignature(pem, make(now, "a"), "b"), false);
  assert.equal(checkSignature(pem, make("2020-01-01T00:00:00Z", "a"), "a"), false);
  assert.equal(checkSignature(pem, new Headers(), "a"), false);
});

test("two channels, repeated delivery, votes and opt-out", async () => {
  execSync("npx prisma migrate deploy", { stdio: "ignore" });
  const { db } = await import("../lib/db");
  const { receiveChat } = await import("../lib/ingest");
  const { listBoars, cleanOldData, recordMessage } = await import("../lib/boars");
  const a = await db.channel.create({ data: { slug: "aaa", broadcasterId: 1, active: true, liveSince: new Date() } });
  const b = await db.channel.create({ data: { slug: "bbb", broadcasterId: 2, active: true, liveSince: new Date() } });
  const say = (id: string, broadcasterId: number, username: string, content: string) => receiveChat(id, { broadcasterId, username, content });

  await say("1", 1, "Pepa", "ahoj");
  await say("1", 1, "Pepa", "ahoj"); // Kick sent it twice
  await say("2", 1, "Pepa", "ahoj");
  await say("3", 2, "Jana", "čau 😂");
  await say("4", 9, "Nikdo", "cizí kanál");
  await say("bot", 1, "BotRix", "Discord https://example.com/bot"); // bots do not count
  await say("bot2", 1, "@ChabrBob", "Podpora https://example.com/bot");
  assert.equal(await db.link.count(), 0);
  // What a bot sent before it was on the list goes away. A card that a person sent too stays.
  const { removeBots } = await import("../lib/ingest");
  await recordMessage(a.id, "@ChabrBob", "x");
  for (const [number, names] of [[1, ["@ChabrBob"]], [2, ["@ChabrBob", "Eva"]]] as const)
    await db.link.create({ data: { channelId: a.id, number, url: "u", urlHash: `b${number}`, platform: "other", previewJson: {}, submissions: { create: names.map((username) => ({ username })) } } });
  await removeBots();
  assert.deepEqual((await db.link.findMany({ include: { submissions: true } })).map((l) => [l.number, l.submissions.length]), [[2, 1]]);
  assert.equal(await db.message.count({ where: { userKey: "chabrbob" } }), 0);
  await db.submission.deleteMany();
  await db.link.deleteMany();
  await say("5", 1, "Eva", "!hlas pepa");
  const rows = await listBoars(a.id, "messages");
  assert.ok(!rows.some((r) => r.username === "BotRix"));
  assert.deepEqual([rows[0].username, rows[0].messages, rows[0].repeats, rows[0].votes], ["Pepa", 2, 1, 1]);
  assert.deepEqual((await listBoars(b.id, "emotes")).map((r) => [r.username, r.emotes]), [["Jana", 1]]);

  await say("6", 1, "Pepa", "!nesleduj");
  await say("7", 1, "Pepa", "tohle se neuloží");
  assert.deepEqual((await listBoars(a.id, "messages")).map((r) => r.username), ["Eva"]);
  await say("8", 1, "Pepa", "!sleduj");
  await say("9", 1, "Pepa", "zpátky");
  assert.equal((await listBoars(a.id, "messages")).length, 2);

  await recordMessage(a.id, "Stary", "x", new Date(Date.now() - 25 * 3_600_000));
  await cleanOldData();
  assert.equal(await db.message.count({ where: { userKey: "stary" } }), 0);
  const text = JSON.stringify(await db.message.findMany());
  assert.ok(!text.includes("zpátky"), "message text must never be stored");
  const link = await db.link.create({ data: { channelId: a.id, number: 99, url: "u", urlHash: "h", platform: "other", previewJson: {}, submissions: { create: { username: "Stary", createdAt: new Date(0) } } } });
  await cleanOldData();
  const { getCard } = await import("../lib/cards");
  const card = await getCard(link.id);
  assert.deepEqual([card.sentCount, card.senders], [1, []]);

  // The stream ends: nothing new is saved, names go after 30 minutes. A new stream starts it again.
  const { receiveStream } = await import("../lib/ingest");
  const count = () => db.message.count({ where: { channelId: a.id } });
  const before = await count();
  assert.ok(before > 0);
  await receiveStream({ broadcasterId: 1, liveSince: null });
  await say("20", 1, "Pepa", "po streamu https://example.com/pozde");
  await cleanOldData();
  assert.equal(await count(), before);
  assert.equal(await db.link.count({ where: { url: { contains: "pozde" } } }), 0);
  await db.channel.update({ where: { id: a.id }, data: { endedAt: new Date(Date.now() - 31 * 60_000) } });
  await db.link.updateMany({ where: { channelId: a.id }, data: { firstSeenAt: new Date(Date.now() - 3_600_000) } });
  await cleanOldData();
  assert.equal(await count(), 0);
  assert.equal(await db.link.count({ where: { channelId: a.id } }), 0); // cards go too
  assert.equal(await db.message.count({ where: { channelId: b.id } }), 1); // the other channel still runs
  await receiveStream({ broadcasterId: 1, liveSince: new Date() });
  await say("21", 1, "Pepa", "nový stream");
  assert.equal(await count(), 1);

  // Spam: 5 links for one person, one count for the same link.
  for (let i = 0; i < 12; i++) await say(`s${i}`, 1, "Spamer", `https://spam-${i}.invalid/x`);
  assert.equal(await db.link.count({ where: { channelId: a.id } }), 5);
  for (let i = 0; i < 4; i++) await say(`r${i}`, 1, "Druhy", "https://spam-0.invalid/x");
  const first = await db.link.findFirstOrThrow({ where: { url: { contains: "spam-0" } } });
  assert.equal((await getCard(first.id)).sentCount, 2);
  await db.$disconnect();
});
