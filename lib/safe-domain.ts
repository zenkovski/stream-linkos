import { safeFetch, readLimited } from "./safe-fetch";

/** Cloudflare's security DNS answers 0.0.0.0 for sites with malware and phishing. When it does not answer, the link passes. */
export async function isDangerous(host: string): Promise<boolean> {
  try {
    const { res } = await safeFetch(`https://security.cloudflare-dns.com/dns-query?type=A&name=${encodeURIComponent(host)}`, 3000, "application/dns-json");
    const j = JSON.parse((await readLimited(res, 50_000, true)).toString("utf8"));
    return !!j.Answer?.some((a: { data: string }) => a.data === "0.0.0.0");
  } catch {
    return false;
  }
}
