import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

export const ADMIN_COOKIE = "ld_admin";

export const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Changes when the password changes, so old logins stop to work. */
export const adminToken = (password: string) => createHmac("sha256", password).update("stream-linkos-admin").digest("base64url");

/** Without ADMIN_PASSWORD, only a browser on this computer is the admin. Always set it on a server. */
export function checkAdmin(host: string, cookie: string | undefined): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return !!cookie && same(cookie, adminToken(password));
}

export async function isAdmin(): Promise<boolean> {
  return checkAdmin((await headers()).get("host") ?? "", (await cookies()).get(ADMIN_COOKIE)?.value);
}
