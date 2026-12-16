import { requireRole } from "@/lib/access";
import { BarChart, Donut } from "@/components/crm/charts";
import { money, monthBuckets, tally } from "../shared";
import { BarChart as BarIcon, IdCard, Target, Award } from "@/components/crm/icons";

type PlacementRow = { created_at: string; revenue: number | null; status: string | null };
type LeadRow = { status: string | null };
type CandidateRow = { domain: string | null };

// Sum placement revenue into 6 ordered monthly buckets (oldest first).
function revenueByMonth(rows: PlacementRow[]): { label: string; value: number }[] {
  const now = new Date();
  const buckets: { key: string; label: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString([], { month: "short" }), value: 0 });
  }
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  for (const r of rows) {
    const d = new Date(r.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const i = index.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (i !== undefined) buckets[i].value += Number(r.revenue) || 0;
  }
  return buckets.map((b) => ({ label: b.label, value: Math.round(b.value) }));
}

export default async function Reports() {
  const { db } = await requireRole(["admin", "super_admin"]);

  // Counts degrade to 0 via tally when a table is absent.
  const [leadsTotal, candidatesTotal, placementsTotal] = await Promise.all([
    tally(db.from("leads").select("*", { count: "exact", head: true })),
    tally(db.from("candidates").select("*", { count: "exact", head: true })),
    tally(db.from("placements").select("*", { count: "exact", head: true })),
  ]);

  // Aggregate rows (each wrapped so a missing table yields an empty set).
  const placements = ((await db
    .from("placements")
    .select("created_at,revenue,status")
    .order("created_at", { ascending: false })
    .limit(2000)).data as PlacementRow[] | null) ?? [];
  const leads = ((await db
    .from("leads")
    .select("status")
    .limit(5000)).data as LeadRow[] | null) ?? [];
  const candidates = ((await db
    .from("candidates")
    .select("domain")
    .limit(5000)).data as CandidateRow[] | null) ?? [];

  const totalRevenue = placements.reduce((s, p) => s + (Number(p.revenue) || 0), 0);

  const cards = [
    { l: "Total Leads", v: leadsTotal, Icon: Target },
    { l: "Candidates", v: candidatesTotal, Icon: IdCard },
    { l: "Placements", v: placementsTotal, Icon: Award },
    { l: "Total Revenue", v: money(totalRevenue), Icon: BarIcon },
  ];

  // Revenue trend: sum by month, else fall back to placement count per month.
  const countBuckets = monthBuckets(placements.map((p) => p.created_at));
  const trend = totalRevenue > 0 ? revenueByMonth(placements) : countBuckets.map((b) => ({ label: b.label, value: b.count }));

  const leadStatus = { new: 0, contacted: 0, qualified: 0, closed: 0 } as Record<string, number>;
  for (const l of leads) { const s = String(l.status ?? ""); if (s in leadStatus) leadStatus[s] += 1; }
  const leadPipeline = [
    { label: "New", value: leadStatus.new, color: "#2f6bff" },
    { label: "Contacted", value: leadStatus.contacted, color: "#f59e0b" },
    { label: "Qualified", value: leadStatus.qualified, color: "#22c55e" },
    { label: "Closed", value: leadStatus.closed, color: "#94a3b8" },
  ];

  const placeStatus = { active: 0, completed: 0, backed_out: 0, refund: 0 } as Record<string, number>;
  for (const p of placements) { const s = String(p.status ?? ""); if (s in placeStatus) placeStatus[s] += 1; }
  const placementStatus = [
    { label: "Active", value: placeStatus.active, color: "#22c55e" },
    { label: "Completed", value: placeStatus.completed, color: "#2f6bff" },
    { label: "Backed out", value: placeStatus.backed_out, color: "#f59e0b" },
    { label: "Refund", value: placeStatus.refund, color: "#94a3b8" },
  ];

  const byDomain = new Map<string, number>();
  for (const c of candidates) { const d = (c.domain ?? "").trim(); if (d) byDomain.set(d, (byDomain.get(d) ?? 0) + 1); }
  const topDomains = [...byDomain.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));

  const hasTrend = trend.some((t) => t.value > 0);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>Read-only aggregates across the staffing pipeline.</p>
        </div>
      </div>

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <div className="label">{c.l}</div>
            <div className="value">{c.v}</div>
            <span className="ic"><c.Icon /></span>
          </div>
        ))}
      </div>

      <div className="ws-split">
        <div className="panel">
          <h2>Revenue Trend (6 months)</h2>
          {hasTrend ? <BarChart data={trend} /> : <p>No placement revenue recorded yet.</p>}
        </div>
        <div className="panel">
          <h2>Lead Pipeline</h2>
          {leads.length ? (
            <Donut segments={leadPipeline} centerTop={String(leads.length)} centerSub="leads" />
          ) : (
            <p>No leads yet.</p>
          )}
        </div>
      </div>

      <div className="ws-split">
        <div className="panel">
          <h2>Placement Status</h2>
          {placements.length ? (
            <Donut segments={placementStatus} centerTop={String(placements.length)} centerSub="placements" />
          ) : (
            <p>No placements yet.</p>
          )}
        </div>
        <div className="panel">
          <h2>Top Domains</h2>
          {topDomains.length ? (
            <BarChart data={topDomains} />
          ) : (
            <p>No candidate domain data yet.</p>
          )}
        </div>
      </div>
    </>
  );
}
