import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { BarChart, Donut } from "@/components/crm/charts";
import { RefreshButton } from "@/components/crm/refresh-button";
import { money, monthBuckets, tally } from "./shared";
import { BarChart as BarIcon, Target, IdCard, TrendingUp, Clock, Chat } from "@/components/crm/icons";

type Metrics = {
  leads_total: number;
  leads_new: number;
  leads_contacted: number;
  leads_qualified: number;
  leads_closed: number;
  leads_unassigned: number;
  leads_mine: number;
  enrollments_total: number;
  enrollments_active: number;
  users_total: number;
  users_active: number;
};

const VIEWS = ["overview", "team"] as const;

export default async function SalesDashboard({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; month?: string; from?: string; to?: string }>;
}) {
  const [{ db, profile }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const view = (VIEWS as readonly string[]).includes(query.view ?? "") ? query.view! : "overview";

  const { data: rpc, error } = await db.rpc("crm_metrics");
  const m: Metrics = (!error && (rpc as Metrics)) || {
    leads_total: 0, leads_new: 0, leads_contacted: 0, leads_qualified: 0, leads_closed: 0,
    leads_unassigned: 0, leads_mine: 0, enrollments_total: 0, enrollments_active: 0, users_total: 0, users_active: 0,
  };

  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const [candidateCount, callsThisWeek] = await Promise.all([
    tally(db.from("candidates").select("*", { count: "exact", head: true })),
    tally(db.from("leads").select("*", { count: "exact", head: true }).gte("created_at", weekAgo)),
  ]);

  const pipelineUnits = m.leads_new + m.leads_contacted + m.leads_qualified;
  const cards = [
    { l: "Revenue", v: money(m.enrollments_total * 1800), sub: "estimate", Icon: BarIcon },
    { l: "Pipeline Value", v: money(pipelineUnits * 1200), sub: "estimate", Icon: TrendingUp },
    { l: "Candidates", v: candidateCount || m.enrollments_total, sub: "in pipeline", Icon: IdCard },
    { l: "Active Leads", v: Math.max(0, m.leads_total - m.leads_closed), sub: `${m.leads_unassigned} unassigned`, Icon: Target },
    { l: "Follow-up Due", v: m.leads_contacted, sub: "contacted stage", Icon: Clock },
    { l: "Calls This Week", v: callsThisWeek, sub: "new activity", Icon: Chat },
  ];

  // Revenue trend from lead creation dates (graceful if RLS limits the rows).
  const { data: leadDates } = await db
    .from("leads")
    .select("created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  const buckets = monthBuckets((leadDates ?? []).map((r) => r.created_at as string));
  const trend = buckets.map((b) => ({ label: b.label, value: Math.round(b.count * 1800) }));

  const pipeline = [
    { label: "New", value: m.leads_new, color: "#2f6bff" },
    { label: "Contacted", value: m.leads_contacted, color: "#f59e0b" },
    { label: "Qualified", value: m.leads_qualified, color: "#22c55e" },
    { label: "Closed", value: m.leads_closed, color: "#94a3b8" },
  ];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Sales Overview</h1>
          <p>Department dashboard for {profile.role === "super_admin" ? "the whole desk" : "your book of work"}.</p>
        </div>
        <RefreshButton />
      </div>

      <div className="ws-toolbar">
        <div className="seg">
          <a className={view === "overview" ? "active" : ""} href="/crm?view=overview">Sales Overview</a>
          <a className={view === "team" ? "active" : ""} href="/crm?view=team">Team Performance</a>
        </div>
        <form className="form inline" action="/crm" method="get">
          <input type="hidden" name="view" value={view} />
          <label>
            Month
            <select name="month" defaultValue={query.month ?? ""}>
              <option value="">This month</option>
              <option value="prev">Last month</option>
              <option value="q">This quarter</option>
              <option value="ytd">Year to date</option>
            </select>
          </label>
          <label>From<input type="date" name="from" defaultValue={query.from ?? ""} /></label>
          <label>To<input type="date" name="to" defaultValue={query.to ?? ""} /></label>
          <Button type="submit" className="ghost">Apply range</Button>
        </form>
      </div>

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <div className="label">{c.l}</div>
            <div className="value">{c.v}</div>
            <div className="sub">{c.sub}</div>
            <span className="ic"><c.Icon /></span>
          </div>
        ))}
      </div>

      <div className="ws-split">
        <div className="panel">
          <h2>Revenue Trend (6 months)</h2>
          <BarChart data={trend} />
        </div>
        <div className="panel">
          <h2>Lead Pipeline</h2>
          <Donut segments={pipeline} centerTop={String(m.leads_total)} centerSub="leads" />
        </div>
      </div>
    </>
  );
}
