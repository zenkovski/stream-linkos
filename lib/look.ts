export const THEMES = { smaragd: "Smaragd", kick: "Kick", tmava: "Tmavá", bila: "Bílá" } as const;
export const EFFECTS = { vlny: "Světelné vlny", lava: "Láva", dvelavy: "Dvě lávy", nic: "Vypnuto" } as const;
/** Colours of the shaders 201, 218 and 202 from our gallery. d = ground, m/a = main, x = second, h = highlight. */
export const LAVA: Record<keyof typeof THEMES, { d: string; m: string; a: string; x: string; h: string }> = {
  smaragd: { d: "#04130d", m: "#0b6b50", a: "#34d399", x: "#0e8f8a", h: "#f2ead8" },
  kick: { d: "#070b05", m: "#1f6b0c", a: "#53fc18", x: "#a8f03c", h: "#f2ffe9" },
  tmava: { d: "#060606", m: "#4a4a4a", a: "#bdbdbd", x: "#7d7d7d", h: "#ffffff" },
  bila: { d: "#ffffff", m: "#dcefe7", a: "#9fdcc4", x: "#b5dfe6", h: "#ffffff" },
};
export type Look = { theme: keyof typeof THEMES; effect: keyof typeof EFFECTS };
export const LOOK_EVENT = "linkos-look";

/** Runs before the first paint, so the page does not flash in the wrong colours. */
export const LOOK_SCRIPT = `(()=>{const r=document.documentElement,g=(k,o,d)=>{try{const v=localStorage.getItem(k);return o.includes(v)?v:d}catch{return d}};
r.dataset.theme=g("linkos-theme",${JSON.stringify(Object.keys(THEMES))},"smaragd");
r.dataset.effect=g("linkos-effect",${JSON.stringify(Object.keys(EFFECTS))},"vlny");
r.classList.toggle("dark",r.dataset.theme!=="bila")})()`;

export function setLook(key: keyof Look, value: string) {
  const root = document.documentElement;
  root.dataset[key] = value;
  root.classList.toggle("dark", root.dataset.theme !== "bila");
  try {
    localStorage.setItem(`linkos-${key}`, value);
  } catch {}
  window.dispatchEvent(new Event(LOOK_EVENT));
}

export function onLook(fn: () => void) {
  window.addEventListener(LOOK_EVENT, fn);
  return () => window.removeEventListener(LOOK_EVENT, fn);
}
