import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Donut, BarChart } from "@/components/crm/charts";

const PERIODS = [
  { key: "week", label: "This Week", days: 7 },
  { key: "month", label: "This Month", days: 30 },
  { key: "quarter", label: "This Quarter", days: 90 },
  { key: "all", label: "All Time", days: 0 },
] as const;

export default async function MyPerformance({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const [{ db, profile }, { period }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const active = PERIODS.find((p) => p.key === period) ?? PERIODS[1];

  let q = db
    .from("leads")
    .select("status,domain,created_at,assigned_to")
    .eq("assigned_to", profile.id)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (active.days > 0) {
    q = q.gte("created_at", new Date(Date.now() - active.days * 86400000).toISOString());
  }
  const { data, error } = await q;
  const rows = error ? [] : data ?? [];

  const generated = rows.length;
  const byStatus = { new: 0, contacted: 0, qualified: 0, closed: 0 } as Record<string, number>;
  const byDomain = new Map<string, number>();
  for (const r of rows) {
    const s = String(r.status);
    if (s in byStatus) byStatus[s] += 1;
    const d = (r.domain as string | null)?.trim();
    if (d) byDomain.set(d, (byDomain.get(d) ?? 0) + 1);
  }
  const converted = byStatus.qualified;
  const lost = byStatus.closed;
  const convRate = generated ? Math.round((converted / generated) * 100) : 0;

  const cards = [
    { l: "Leads Generated", v: generated },
    { l: "Converted", v: converted },
    { l: "Lost", v: lost },
    { l: "Conversion Rate", v: `${convRate}%` },
  ];

  const pipeline = [
    { label: "New", value: byStatus.new, color: "#2f6bff" },
    { label: "Contacted", value: byStatus.contacted, color: "#f59e0b" },
    { label: "Qualified", value: byStatus.qualified, color: "#22c55e" },
    { label: "Closed", value: byStatus.closed, color: "#94a3b8" },
  ];
  const domains = [...byDomain.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value]) => ({ label, value }));

  return (
    <>
      <h1>My Performance</h1>
      <p>Your personal lead generation and conversion stats.</p>

      <div className="seg">
        {PERIODS.map((p) => (
          <Link key={p.key} href={`/crm/performance?period=${p.key}`} className={active.key === p.key ? "active" : ""}>
            {p.label}
          </Link>
        ))}
      </div>

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <div className="label">{c.l}</div>
            <div className="value">{c.v}</div>
          </div>
        ))}
      </div>

      <div className="ws-split">
        <div className="panel">
          <h2>Pipeline Status Breakdown</h2>
          <Donut segments={pipeline} centerTop={String(generated)} centerSub="leads" />
        </div>
        <div className="panel">
          <h2>Domain Focus</h2>
          {domains.length ? (
            <BarChart data={domains} />
          ) : (
            <p>No domain data for this period. Domains are captured when you create leads.</p>
          )}
        </div>
      </div>
    </>
  );
}
