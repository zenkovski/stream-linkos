import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { LiveDot } from "@/components/live-dot";
import { StripTrack } from "@/components/strip-track";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { DEMO_SLUG } from "@/lib/types";

/** A slow strip with the pictures of all streamers, live ones first. The mouse slows it down and can drag it. With only a few channels it does not show. */
export async function FaceStrip() {
  const channels = await db.channel.findMany({ where: { slug: { not: DEMO_SLUG } }, orderBy: { createdAt: "asc" } });
  channels.sort((a, b) => Number(getStatus(b.slug).live) - Number(getStatus(a.slug).live));
  if (channels.length < 6) return null;
  const row = Array.from({ length: Math.ceil(24 / channels.length) }, () => channels).flat(); // long enough for a wide screen
  return (
    <StripTrack seconds={row.length * 3}>
      {[0, 1].map((copy) => (
        <ul key={copy} aria-label={copy ? undefined : "Streameři"} aria-hidden={!!copy}>
          {row.map((c, i) => {
            const again = !!copy || i >= channels.length; // a reader and the Tab key get each streamer only once
            const live = getStatus(c.slug).live;
            return (
              <li key={i} aria-hidden={again}>
                <Link href={`/c/${c.slug}`} prefetch={false} title={live ? `${c.slug}, vysílá` : c.slug} aria-label={c.slug} tabIndex={again ? -1 : undefined} className={`relative block rounded-full border-2 transition-[scale,border-color] hover:scale-108 hover:border-primary ${live ? "border-live" : ""}`}>
                  <Avatar src={avatarFor(c)} name={c.slug} className="size-16 text-2xl sm:size-22" />
                  {live && <LiveDot className="absolute right-0.5 bottom-0.5 size-5 border-[3px] border-background" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </StripTrack>
  );
}
