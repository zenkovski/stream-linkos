/** The name from the address of a TikTok or Instagram profile. */
export function profileOf(url: string): string | undefined {
  const name = url.match(/^https:\/\/www\.(?:tiktok\.com\/@|instagram\.com\/)([\w.]+)$/)?.[1];
  return name && !/^(explore|reels?|stories|accounts|direct|about|p|tv)$/.test(name) ? name : undefined;
}

/** Official player for a card, or null when the platform has none. Links are already normalized by lib/links.ts. */
export function embedFor(platform: string, url: string): { src: string; box: string } | null {
  const id = (re: RegExp) => url.match(re)?.[1];
  const profile = profileOf(url);
  if (profile && platform === "tiktok") return { src: `https://www.tiktok.com/embed/@${profile}`, box: "h-[75svh] w-[min(94vw,420px)] bg-white" };
  if (profile && platform === "instagram") return { src: `https://www.instagram.com/${profile}/embed/`, box: "h-[60svh] w-[min(94vw,420px)] bg-white" };
  if (platform === "youtube") {
    const v = id(/[?&]v=([\w-]{11})$/);
    return v ? { src: `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&rel=0`, box: "aspect-video w-[min(94vw,770px,130svh)]" } : null;
  }
  if (platform === "tiktok") {
    const v = id(/\/(?:video|photo)\/(\d+)$/);
    return v ? { src: `https://www.tiktok.com/player/v1/${v}?autoplay=1&description=1&rel=0`, box: "aspect-[9/16] w-[min(94vw,320px,40svh)]" } : null;
  }
  if (platform === "x") {
    const v = id(/\/status\/(\d+)$/);
    return v ? { src: `https://platform.twitter.com/embed/Tweet.html?id=${v}&dnt=true&lang=cs`, box: "h-[60svh] w-[min(94vw,400px)]" } : null;
  }
  if (platform === "instagram") {
    const m = url.match(/\/(p|reel)\/([\w-]+)\/$/);
    return m ? { src: `https://www.instagram.com/${m[1]}/${m[2]}/embed/`, box: "h-[60svh] w-[min(94vw,350px)]" } : null;
  }
  if (platform === "image") {
    const v = id(/^https?:\/\/(?:www\.|m\.)?imgur\.com\/(?:a|gallery)\/(?:[\w-]*-)?(\w{5,8})$/);
    return v ? { src: `https://imgur.com/a/${v}/embed?pub=true`, box: "h-[75svh] w-[min(94vw,640px)] bg-white" } : null;
  }
  return null;
}

// Players of other companies can set cookies, so they need a yes from the visitor first.
// "linkos-prehravace" is a yes for all of them, "linkos-imgur" only for the pictures in the cards.
const ALL = "linkos-prehravace";
const IMGUR = "linkos-imgur";
const CHANGE = "linkos-souhlas";
const read = (key: string, value = "ano") => {
  try {
    return localStorage.getItem(key) === value;
  } catch {
    return false;
  }
};
export const hasConsent = () => read(ALL);
export const hasImgur = () => read(ALL) || read(IMGUR);
/** The visitor said yes or no, so the page does not ask again. */
export const answered = () => hasImgur() || read(ALL, "ne");
export function refuse() {
  try {
    localStorage.setItem(ALL, "ne");
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}
export function setConsent(yes: boolean, only?: "imgur") {
  try {
    if (yes) localStorage.setItem(only ? IMGUR : ALL, "ano");
    else for (const key of [ALL, IMGUR]) localStorage.removeItem(key);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}
/** For useSyncExternalStore: all cards change at once after a yes, also in other tabs. */
export function onConsent(call: () => void) {
  for (const name of [CHANGE, "storage"]) window.addEventListener(name, call);
  return () => {
    for (const name of [CHANGE, "storage"]) window.removeEventListener(name, call);
  };
}
