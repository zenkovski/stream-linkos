export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { resume } = await import("./lib/ingest");
  await resume().catch((e) => console.error("[start]", e));
}
