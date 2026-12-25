"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFlow } from "@/components/use-flow";
import { chatWords } from "@/lib/chat-words";

/** Odkazy | Chateři, over the content of a channel. */
export function ChannelTabs({ slug }: { slug: string }) {
  const path = usePathname();
  const { list, drop, flow, follow } = useFlow(path);
  return (
    <nav aria-label="Záložky" className="glass mt-6 w-fit rounded-full p-1.5">
      <div ref={list} className="relative flex" onPointerLeave={() => flow()}>
        <span ref={drop} aria-hidden className="drop" />
        {[["", "Odkazy"], ["/chat", chatWords(slug).tab]].map(([end, label]) => {
          const on = path === `/c/${slug}${end}`;
          return (
            <Link key={end} href={`/c/${slug}${end}`} aria-current={on ? "page" : undefined} onPointerEnter={follow} className={`relative flex h-10 items-center rounded-full px-6 font-heading text-lg font-semibold transition-colors ${on ? "" : "text-foreground/75 hover:text-foreground"}`}>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
