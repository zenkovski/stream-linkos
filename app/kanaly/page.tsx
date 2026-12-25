import type { Metadata } from "next";
import { Backdrop } from "@/components/backdrop";
import { ChannelList } from "@/components/channel-list";
import { ConnectForm } from "@/components/connect-form";
import { LiveCount } from "@/components/live-count";
import { Lava } from "@/components/lava";
import { isAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Kanály | Stream Linkos", description: "Seznam streamerů, od kterých sbíráme odkazy z chatu." };
export const dynamic = "force-dynamic";

export default async function Channels() {
  const admin = await isAdmin();
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
      <Backdrop />
      <Lava />
      <h1 className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-3 text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Kanály <LiveCount /></h1>
      <ChannelList className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" />
      <div className="mt-10 max-w-xl">
        <ConnectForm admin={admin} />
      </div>
    </main>
  );
}
