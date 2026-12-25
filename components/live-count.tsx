import { Refresh } from "@/components/refresh";
import { db } from "@/lib/db";
import { getStatus } from "@/lib/ingest";

/** "● 4 live" for a heading. It also keeps the page fresh. */
export async function LiveCount() {
  const count = (await db.channel.findMany({ select: { slug: true } })).filter((c) => getStatus(c.slug).live).length;
  return (
    <>
      <Refresh />
      {count > 0 && (
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 font-sans text-base leading-none font-semibold tracking-normal tabular-nums">
          <span aria-hidden className="size-2.5 rounded-full bg-live" /> {count} live
        </span>
      )}
    </>
  );
}
