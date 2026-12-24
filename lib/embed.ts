/** Official player for a card, or null when the platform has none. Links are already normalized by lib/links.ts. */
export function embedFor(platform: string, url: string): { src: string; box: string } | null {
  const id = (re: RegExp) => url.match(re)?.[1];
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
  return null;
}

// Players of other companies can set cookies, so they need a yes from the visitor first.
const CONSENT = "linkos-prehravace";
export function hasConsent() {
  try {
    return localStorage.getItem(CONSENT) === "ano";
  } catch {
    return false;
  }
}
export function setConsent(yes: boolean) {
  try {
    if (yes) localStorage.setItem(CONSENT, "ano");
    else localStorage.removeItem(CONSENT);
  } catch {}
}
