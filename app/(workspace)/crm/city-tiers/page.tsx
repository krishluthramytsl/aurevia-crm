import { requireRole } from "@/lib/access";
import { cityTier, TIER_LABEL, type CityTier } from "@/lib/citytier";

type Job = { id: string; title: string; location: string | null; status: string };

const ORDER: CityTier[] = ["metro", "tier1", "tier2", "remote", "other"];

export default async function CityTiers() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db
    .from("job_orders")
    .select("id,title,location,status")
    .eq("status", "open")
    .limit(5000);
  const jobs = (data as Job[]) ?? [];

  const counts: Record<CityTier, number> = { remote: 0, metro: 0, tier1: 0, tier2: 0, other: 0 };
  for (const j of jobs) counts[cityTier(j.location)]++;
  const total = jobs.length;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Open roles by city tier</h1>
          <p>Where demand sits across metros, Tier-1/Tier-2 cities and remote. Useful for relocation and sourcing.</p>
        </div>
      </div>

      <div className="metric-grid">
        {ORDER.map((t) => (
          <div className="metric" key={t}>
            <p className="label">{TIER_LABEL[t]}</p>
            <p className="value">{counts[t]}</p>
          </div>
        ))}
      </div>

      <section className="panel scroll">
        <h2>Share of {total} open role(s)</h2>
        <table>
          <thead><tr><th>Tier</th><th>Roles</th><th>Share</th></tr></thead>
          <tbody>
            {ORDER.map((t) => (
              <tr key={t}><td>{TIER_LABEL[t]}</td><td>{counts[t]}</td><td>{pct(counts[t])}%</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
