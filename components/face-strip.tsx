import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { avatarFor } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";
import { DEMO_SLUG } from "@/lib/types";

/** A slow strip with the pictures of all streamers. It stops under the mouse. With only a few channels it does not show. */
export async function FaceStrip() {
  const channels = await db.channel.findMany({ where: { slug: { not: DEMO_SLUG } }, orderBy: { createdAt: "asc" } });
  if (channels.length < 6) return null;
  const row = Array.from({ length: Math.ceil(24 / channels.length) }, () => channels).flat(); // long enough for a wide screen
  return (
    <div className="strip" style={{ "--time": `${row.length * 3}s` } as React.CSSProperties}>
      {[0, 1].map((copy) => (
        <ul key={copy} aria-label={copy ? undefined : "Streameři"} aria-hidden={!!copy}>
          {row.map((c, i) => {
            const again = !!copy || i >= channels.length; // a reader and the Tab key get each streamer only once
            const live = getStatus(c.slug).live;
            return (
              <li key={i} aria-hidden={again}>
                <Link href={`/c/${c.slug}`} prefetch={false} title={live ? `${c.slug}, vysílá` : c.slug} aria-label={c.slug} tabIndex={again ? -1 : undefined} className={`block rounded-full border-2 transition-[scale,border-color] hover:scale-108 hover:border-primary ${live ? "border-primary" : ""}`}>
                  <Avatar src={avatarFor(c)} name={c.slug} className="size-16 text-2xl sm:size-22" />
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
