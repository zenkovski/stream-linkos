"use client";

import { Eye, RefreshCw } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ChannelTabs } from "@/components/channel-tabs";
import { KickLogo } from "@/components/kick-logo";
import { useLive } from "@/components/live";
import { Button } from "@/components/ui/button";

type Props = { slug: string; avatar: string | null; demo: boolean };

export function ChannelHeader({ slug, avatar, demo }: Props) {
  const { status } = useLive();
  return (
    <header>
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-8 pb-2">
        <Avatar src={avatar} name={demo ? "U" : slug} className="size-20 text-3xl" />
        <div>
          <p className="flex items-center gap-2 font-heading text-3xl leading-tight font-bold tracking-tight">
            {demo ? (
              "Ukázka"
            ) : (
              <a href={`https://kick.com/${slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                {slug} <KickLogo className="size-5" />
              </a>
            )}
          </p>
          {demo ? (
            <p className="text-sm text-muted-foreground">Vymyšlení lidé a vymyšlené zprávy</p>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <span className={`size-2 rounded-full ${!status.connected ? "bg-red-500" : status.live ? "bg-live" : "bg-muted-foreground"}`} />
              {!status.connected ? "Chat není připojený" : status.live ? "Stream běží" : "Stream je vypnutý, čekáme na další"}
              {status.live && <span className="tabular-nums">{status.perMinute} zpráv/min</span>}
              {status.watching > 0 && <span className="flex items-center gap-1 tabular-nums" title="Kolik lidí má teď tuhle stránku otevřenou"><Eye aria-hidden className="size-4" /> {status.watching} na webu</span>}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <Updated />
        </div>
      </div>
      <ChannelTabs slug={slug} />
      </div>
    </header>
  );
}

/** When the page last got data, and a button that loads it again. */
function Updated() {
  const { updated, refresh } = useLive();
  return (
    <span className="flex items-center gap-2 text-sm text-muted-foreground">
      {updated && <span className="tabular-nums">Aktualizováno {new Date(updated).toLocaleTimeString("cs-CZ")}</span>}
      <Button variant="outline" onClick={refresh}>
        <RefreshCw /> Aktualizovat
      </Button>
    </span>
  );
}
