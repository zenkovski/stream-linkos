// Fills the "_ukazka" channel with invented people. Never touches other channels.
import { handleBoarCommand, recordMessage } from "../lib/boars";
import { db } from "../lib/db";
import { normalizeUrl } from "../lib/links";
import { fetchPreview, saveThumb } from "../lib/preview";
import { DEMO_SLUG } from "../lib/types";

// Real public posts, one for each platform. The people who "sent" them are invented.
const LINKS: [string, string[], number, number][] = [
  ["https://www.youtube.com/watch?v=jNQXAC9IVRw", ["Ukazkovy_Kanec", "TichaVoda", "Ukazkovy_Kanec"], 7, 1],
  ["https://www.tiktok.com/@scout2015/video/6718335390845095173", ["EmojiBabicka"], 4, 2],
  ["https://x.com/TheEllenShow/status/440322224407314432", ["CapslockPepa", "KopirkaTest"], 3, 0],
  ["https://www.instagram.com/p/CUbHfhpswxt/", ["TichaVoda"], 5, 1],
];

const PEOPLE: [string, number, string[]][] = [
  ["Ukazkovy_Kanec", 42, ["CHRO CHRO", "CHRO CHRO", "jedeme dál", "pusť to video"]],
  ["EmojiBabicka", 25, ["😂😂😂😂", "🔥🔥 to je ono 🔥", "[emote:1:KEKW] [emote:1:KEKW]", "❤️ zdravím chat"]],
  ["CapslockPepa", 31, ["PROČ TO SEKÁ", "HALÓ", "SLYŠÍTE MĚ", "UŽ TO JEDE", "NE NEJEDE"]],
  ["TichaVoda", 6, ["ahoj", "dobrý stream", "jdu spát"]],
  ["KopirkaTest", 28, ["první!!!", "první!!!", "první!!!", "druhý"]],
];

async function main() {
  const { id } = await db.channel.upsert({ where: { slug: DEMO_SLUG }, create: { slug: DEMO_SLUG, }, update: {} });
  await db.message.deleteMany({ where: { channelId: id } });
  await db.boarVote.deleteMany({ where: { channelId: id } });
  for (const [name, count, texts] of PEOPLE)
    for (let i = 0; i < count; i++) await recordMessage(id, name, texts[i % texts.length], new Date(Date.now() - i * 97_000));
  await handleBoarCommand(id, "TichaVoda", "!divocak Ukazkovy_Kanec");
  await handleBoarCommand(id, "EmojiBabicka", "!divočák @ukazkovy_kanec");
  await handleBoarCommand(id, "Ukazkovy_Kanec", "!divocak KopirkaTest");
  await handleBoarCommand(id, "Ukazkovy_Kanec", "!divocak CapslockPepa"); // moves the vote
  await handleBoarCommand(id, "TichaVoda", "!divocak nikdo_takovy"); // ignored
  const link = { channelId: id };
  await db.linkVote.deleteMany({ where: { link } });
  await db.submission.deleteMany({ where: { link } });
  await db.link.deleteMany({ where: link });
  for (const [i, [raw, senders, likes, dislikes]] of LINKS.entries()) {
    const { url, hash, platform } = normalizeUrl(raw)!;
    const votes = Array.from({ length: likes + dislikes }, (_, n) => ({ voterKey: `demo:${n}`, value: n < likes ? 1 : -1 }));
    const row = await db.link.create({
      data: { ...link, number: i + 1, url, urlHash: hash, platform, seenByStreamerAt: i === 0 ? new Date() : null, submissions: { create: senders.map((username) => ({ username })) }, votes: { create: votes } },
    });
    const p = await fetchPreview(platform, url).catch((e) => console.log(platform, String(e)));
    const thumbUrl = p?.image ? await saveThumb(row.id, p.image) : null;
    await db.link.update({ where: { id: row.id }, data: { title: p?.title, author: p?.author, thumbUrl, previewJson: p ? {} : { failed: true } } });
    console.log(platform, p?.title?.slice(0, 50), thumbUrl ? "+ obrázek" : "bez obrázku");
  }
  await db.$disconnect();
}
void main();
