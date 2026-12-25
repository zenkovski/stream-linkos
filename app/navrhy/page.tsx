import type { Metadata } from "next";
import { Backdrop } from "@/components/backdrop";
import { ConnectForm } from "@/components/connect-form";
import { IdeaForm } from "@/components/idea-form";
import { Lava } from "@/components/lava";
import { isAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Nápady | Stream Linkos", description: "Navrhni vylepšení nebo dalšího streamera." };
export const dynamic = "force-dynamic";

export default async function Ideas() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
      <Backdrop />
      <Lava />
      <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Máš <span className="text-primary">nápad</span>?</h1>
      <p className="mt-5 max-w-xl text-lg text-foreground/85">Co tu chybí, co zlobí nebo kterého streamera přidat. Jméno psát nemusíš.</p>
      <div className="mt-12 grid items-start gap-3 lg:grid-cols-[3fr_2fr]">
        <div className="rounded-3xl border bg-card p-6 sm:p-8"><IdeaForm /></div>
        <div className="rounded-3xl border bg-card p-6 *:mt-0 sm:p-8"><ConnectForm admin={await isAdmin()} /></div>
      </div>
    </main>
  );
}
