import { db } from "@/lib/db";

/** For the admin: visitors of each channel in the last 14 days. */
export async function Visits() {
  const rows = await db.visit.findMany({ include: { channel: { select: { slug: true } } }, orderBy: [{ day: "desc" }, { people: "desc" }], take: 60 });
  const days = [...new Set(rows.map((r) => r.day))].slice(0, 14);
  return (
    <section aria-labelledby="navstevnost" className="mt-6">
      <h2 id="navstevnost" className="mb-3 text-xl font-semibold">Návštěvnost</h2>
      <div className="max-h-80 overflow-auto rounded-xl border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-muted-foreground">
            <tr>
              <th className="p-3 font-medium">Den</th>
              <th className="p-3 font-medium">Kanál</th>
              <th className="p-3 text-right font-medium">Lidí</th>
              <th className="p-3 text-right font-medium">Nejvíc naráz</th>
            </tr>
          </thead>
          <tbody>
            {rows.filter((r) => days.includes(r.day)).map((r) => (
              <tr key={r.day + r.channelId} className="border-b last:border-0">
                <td className="p-3">{new Date(`${r.day}T12:00`).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" })}</td>
                <td className="p-3">{r.channel.slug}</td>
                <td className="p-3 text-right font-semibold tabular-nums">{r.people}</td>
                <td className="p-3 text-right tabular-nums">{r.peak}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="p-3 text-muted-foreground">Zatím tu nikdo nebyl.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
