// Next.js does not serve files that appear in /public after the build, so we serve thumbnails here.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_TYPES, THUMB_DIR } from "@/lib/preview";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const ext = name.match(/^[a-z0-9]+\.([a-z]+)$/)?.[1];
  const type = Object.keys(IMAGE_TYPES).find((t) => IMAGE_TYPES[t] === ext);
  if (!type) return new Response(null, { status: 404 });
  try {
    return new Response(new Uint8Array(await readFile(path.join(THUMB_DIR, name))), {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
