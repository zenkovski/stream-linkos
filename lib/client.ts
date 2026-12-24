async function send<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new Error("Server neodpovídá.");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Něco se nepovedlo.");
  return data;
}

export const postJson = <T,>(url: string, body: unknown) => send<T>("POST", url, body);
export const remove = (url: string) => send("DELETE", url);
