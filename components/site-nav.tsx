import { connection } from "next/server";
import { NavPill } from "@/components/nav-pill";

const web = (url?: string) => (url?.startsWith("https://") ? url : null);

export async function SiteNav() {
  await connection(); // read the addresses at run time, not at build time
  return <NavPill github={web(process.env.GITHUB_URL)} support={web(process.env.SUPPORT_URL)} />;
}
