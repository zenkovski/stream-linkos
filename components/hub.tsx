"use client";

import { Bot, Box, Database, Layers, MessageSquare, Palette, Radio, Server, ShieldCheck, TestTube, Zap } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/logo";

// icon, name, short text, longer text, x %, y %
const PARTS = [
  [MessageSquare, "Kick API", "nové zprávy z chatu", "Oficiální cesta. Nové zprávy chodí z Kicku samy, nemusíme se pořád ptát.", 14, 18],
  [ShieldCheck, "RSA podpis", "pozná falešnou zprávu", "Kick každou zprávu podepíše. Když podpis nesedí nebo je starý, zprávu zahodíme.", 14, 50],
  [Radio, "oEmbed a OG tagy", "titulek a obrázek", "Náhledy z YouTube, TikToku, X a webů. Bez placených služeb. Adresy do vnitřní sítě jsou zakázané.", 14, 82],
  [Layers, "Next.js", "web i server v jednom", "Jedna appka obslouží stránky, příjem zpráv i databázi. Není potřeba nic dalšího spouštět.", 36, 12],
  [Server, "Server (VPS)", "běží ve dne v noci", "Pronajatý počítač v datacentru. Appka na něm běží pořád, i když je můj počítač vypnutý.", 64, 12],
  [Database, "SQLite a Prisma", "databáze v jednom souboru", "Snadno se zálohuje. Text zpráv v ní není, jen počty z posledního streamu.", 86, 18],
  [Zap, "Server-Sent Events", "živé karty", "Server pošle novou kartu rovnou do prohlížeče. Stránku nemusíš obnovovat.", 86, 50],
  [Palette, "Shadery", "láva a světelné vlny", "Pohyblivé pozadí v barvě vzhledu. Usne, když není vidět, a jde vypnout.", 86, 82],
  [Box, "Docker", "stejné všude", "Appka běží stejně na počítači i na serveru. Data přežijí restart.", 36, 88],
  [TestTube, "Testy", "podpis, hlasy, soukromí", "Testy hlídají i to, že se text zprávy nikdy neuloží.", 64, 88],
] as const;

export function Hub() {
  const [on, setOn] = useState(0);
  const Icon = PARTS[on][0];
  return (
    <div>
      <div className="relative grid grid-cols-2 gap-2 rounded-2xl border bg-card/60 p-3 lg:block lg:h-[480px] lg:p-0">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 hidden size-full lg:block">
          {PARTS.map(([, name, , , x, y], i) => (
            <path key={name} className={`wire ${i === on ? "wire-on" : ""}`} d={`M${x},${y} C${(x + 50) / 2},${y} ${(x + 50) / 2},50 50,50`} />
          ))}
        </svg>
        <div className="col-span-2 mx-auto my-3 flex size-24 items-center justify-center rounded-3xl border border-primary bg-secondary text-primary lg:absolute lg:top-1/2 lg:left-1/2 lg:my-0 lg:-translate-1/2">
          <Logo className="size-14" />
        </div>
        {PARTS.map(([PartIcon, name, text, , x, y], i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === on}
            onClick={() => setOn(i)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
            onFocus={() => setOn(i)}
            style={{ left: `${x}%`, top: `${y}%` }}
            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border bg-card p-3 text-left lg:absolute lg:w-52 lg:-translate-1/2 ${i === on ? "border-primary" : ""}`}
          >
            <PartIcon className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{name}</span>
              <span className="block text-xs leading-snug text-muted-foreground">{text}</span>
            </span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3 flex min-h-24 items-start gap-4 rounded-2xl border bg-card p-5">
        <Icon className="mt-0.5 size-7 shrink-0 text-primary" />
        <div>
          <p className="text-lg font-semibold">{PARTS[on][1]}</p>
          <p className="text-muted-foreground">{PARTS[on][3]}</p>
        </div>
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Bot className="size-4 text-primary" /> Postaveno s Claude Code.
      </p>
    </div>
  );
}
