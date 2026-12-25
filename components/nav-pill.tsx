"use client";

import { CircleQuestionMark, Heart, House, Info, LayoutGrid, Lightbulb, Palette, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DropDown } from "@/components/drop-down";
import { GithubIcon } from "@/components/github-icon";
import { Logo } from "@/components/logo";
import { LookOptions } from "@/components/look-menu";
import { useFlow } from "@/components/use-flow";

const PAGES = [
  { href: "/", label: "Domů", Icon: House },
  { href: "/kanaly", label: "Kanály", Icon: Users },
  { href: "/jak-to-funguje", label: "Jak to funguje", Icon: CircleQuestionMark },
  { href: "/proc", label: "Proč", Icon: Info },
  { href: "/navrhy", label: "Nápady", Icon: Lightbulb },
];
const OUT = { target: "_blank", rel: "noopener noreferrer" };

/** Floating glass menu. A phone has only the logo and a grid button with everything else. GitHub and heart show only when their address is set. */
export function NavPill({ github, support, waiting }: { github: string | null; support: string | null; waiting: number | null }) {
  const pages = waiting === null ? PAGES : [...PAGES, { href: "/sprava", label: `Správa${waiting ? ` (${waiting})` : ""}`, Icon: Settings }];
  const url = usePathname();
  const path = url.startsWith("/c/") ? "/kanaly" : url; // a channel page belongs to Kanály
  const { list, drop, flow, follow } = useFlow(path);
  const side = "relative flex h-11 shrink-0 items-center gap-2 rounded-full px-3 font-medium";
  const tile = "flex min-h-20 flex-col justify-between gap-2 rounded-2xl border p-3 font-medium";

  return (
    <nav aria-label="Hlavní" className="glass sticky top-3 z-30 mx-auto mt-3 flex w-[calc(100%-1.5rem)] items-center justify-between gap-3 rounded-full p-2 md:w-fit md:justify-start">
      <Link href="/" aria-label="Stream Linkos, úvod" className="flex shrink-0 items-center gap-2.5 rounded-full font-heading text-xl font-bold md:pr-2">
        <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Logo className="size-8" />
        </span>
        <span className="md:max-xl:hidden">Stream Linkos</span>
      </Link>

      <div ref={list} className="relative hidden md:flex" onPointerLeave={() => flow()}>
        <span ref={drop} aria-hidden className="drop" />
        {pages.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={path === t.href ? "page" : undefined}
            onPointerEnter={follow}
            className={`relative flex h-11 items-center rounded-full px-3 font-medium whitespace-nowrap lg:px-4 transition-colors ${path === t.href ? "" : "text-foreground/85 hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        ))}
        <DropDown label="Vzhled" className="relative ml-3 shrink-0" onPointerEnter={follow} button={<><Palette className="size-5" /> <span className="max-lg:hidden">Vzhled</span></>} panel="mt-4 w-72">
          <LookOptions />
        </DropDown>
        {github && (
          <a href={github} {...OUT} aria-label="GitHub" onPointerEnter={follow} className={side}>
            <GithubIcon /> <span className="max-xl:hidden">GitHub</span>
          </a>
        )}
        {support && (
          <a href={support} {...OUT} aria-label="Podpořit projekt" title="Podpořit projekt" onPointerEnter={follow} className={`${side} text-primary`}>
            <Heart aria-hidden className="size-5 fill-current" />
          </a>
        )}
      </div>

      <DropDown label="Menu" className="md:hidden" button={<LayoutGrid className="size-6" />} panel="top-full mt-2 max-h-[calc(100svh-6rem)] w-full overflow-y-auto">
        <div className="mb-4 grid grid-cols-2 gap-2">
          {pages.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`${tile} ${path === href ? "border-primary/60 bg-primary/15" : "bg-card"}`}>
              <Icon aria-hidden className="size-6 text-primary" /> {label}
            </Link>
          ))}
          {github && (
            <a href={github} {...OUT} className={`${tile} col-span-2 bg-card`}>
              <GithubIcon className="size-6 text-primary" /> GitHub
            </a>
          )}
          {support && (
            <a href={support} {...OUT} className={`${tile} col-span-2 bg-card`}>
              <Heart aria-hidden className="size-6 fill-current text-primary" /> Podpořit projekt
            </a>
          )}
        </div>
        <LookOptions />
      </DropDown>
    </nav>
  );
}
