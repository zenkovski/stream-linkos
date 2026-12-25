import { connection } from "next/server";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { NavPill } from "@/components/nav-pill";

const web = (url?: string) => (url?.startsWith("https://") ? url : null);

export async function SiteNav() {
  await connection(); // read the addresses at run time, not at build time
  // The admin sees how many ideas and requests wait.
  const waiting = (await isAdmin()) ? (await db.idea.count()) + (await db.channelRequest.count()) : null;
  return <NavPill waiting={waiting} github={web(process.env.GITHUB_URL)} support={web(process.env.SUPPORT_URL)} />;
}
