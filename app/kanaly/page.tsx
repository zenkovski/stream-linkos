import type { Metadata } from "next";
import { Backdrop } from "@/components/backdrop";
import { ChannelList } from "@/components/channel-list";
import { ChannelRequests } from "@/components/channel-requests";
import { ConnectForm } from "@/components/connect-form";
import { Lava } from "@/components/lava";
import { Visits } from "@/components/visits";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Kanály | Stream Linkos", description: "Seznam streamerů, od kterých sbíráme odkazy z chatu." };
export const dynamic = "force-dynamic";

export default async function Channels() {
  const admin = await isAdmin();
  const requests = admin ? await db.channelRequest.findMany({ orderBy: { createdAt: "asc" } }) : [];
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
      <Backdrop />
      <Lava />
      <h1 className="mb-10 text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Kanály</h1>
      <ChannelList className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" />
      <div className="mt-10 max-w-xl">
        <ConnectForm admin={admin} />
        {requests.length > 0 && <ChannelRequests slugs={requests.map((r) => r.slug)} />}
        {admin && <Visits />}
      </div>
    </main>
  );
}
