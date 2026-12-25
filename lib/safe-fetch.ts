// Strangers in chat choose these URLs. The server must never open private network addresses.
import dns from "node:dns";
import net from "node:net";
import { Agent, fetch, type Response } from "undici";
import { domainMatches } from "./links";

const v4 = new net.BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) v4.addSubnet(ip, bits, "ipv4");

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) return !v4.check(ip, "ipv4");
  // Public IPv6 is 2000::/3. 2002::/16 can wrap a private IPv4 address.
  return net.isIPv6(ip) && /^[23][0-9a-f]{3}:/i.test(ip) && !/^2002:/i.test(ip);
}

const agent = new Agent({
  connect: {
    timeout: 5000,
    lookup: (host, opts, cb) =>
      dns.lookup(host, { ...opts, all: true }, (err, addrs) => {
        if (err) return cb(err, "", 0);
        if (!addrs.length || addrs.some((a) => !isPublicIp(a.address)))
          return cb(Object.assign(new Error("Blocked address"), { code: "EBLOCKED" }), "", 0);
        if (opts.all) return (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, addrs);
        cb(null, addrs[0].address, addrs[0].family);
      }),
  },
});

export async function safeFetch(start: string, timeoutMs = 5000, accept = "*/*"): Promise<{ res: Response; url: string }> {
  const signal = AbortSignal.timeout(timeoutMs);
  let url = new URL(start);
  const jar = new Map<string, { domain: string; pair: string }>(); // only for this one call: some sites redirect in a circle without cookies
  jar.set("youtube.com SOCS", { domain: "youtube.com", pair: "SOCS=CAI" }); // else YouTube shows its cookie question, not the page
  for (let hop = 0; hop < 6; hop++) {
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!/^https?:$/.test(url.protocol) || url.port || (net.isIP(host) && !isPublicIp(host)))
      throw new Error("Blocked URL");
    const cookie = [...jar.values()].filter((c) => domainMatches(host, [c.domain])).map((c) => c.pair).join("; ");
    const res = await fetch(url, {
      dispatcher: agent,
      redirect: "manual",
      signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; LinkDropBot/1.0; link preview)",
        accept,
        "accept-language": "cs,en;q=0.8",
        ...(cookie && { cookie }),
      },
    });
    for (const line of res.headers.getSetCookie()) {
      const pair = line.split(";")[0].trim();
      const domain = line.match(/;\s*domain=\.?([^;\s]+)/i)?.[1].toLowerCase() ?? host;
      if (domainMatches(host, [domain])) jar.set(`${domain} ${pair.split("=")[0]}`, { domain, pair });
    }
    const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!next) return { res, url: url.toString() };
    await res.body?.cancel();
    url = new URL(next, url);
  }
  throw new Error("Too many redirects");
}

/** Reads at most `max` bytes. With `strict`, a bigger body is an error. */
export async function readLimited(res: Response, max: number, strict = false): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (res.body)
    for await (const chunk of res.body) {
      chunks.push(chunk);
      size += chunk.length;
      if (size > max) {
        if (strict) throw new Error("Body too large");
        break;
      }
    }
  return Buffer.concat(chunks);
}
