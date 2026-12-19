import { requireRole } from "@/lib/access";
import {
  Briefcase,
  Send,
  Target,
  Clock,
  Award,
  User,
  Building,
  TrendingUp,
  PieChart,
} from "@/components/crm/icons";
import type { CountResult } from "../shared";

const FUNNEL = ["submitted", "screening", "interview", "offer", "placed", "rejected"] as const;
const FUNNEL_LABEL: Record<(typeof FUNNEL)[number], string> = {
  submitted: "Submitted",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  placed: "Placed",
  rejected: "Rejected",
};

const PLACEMENT_STATUS = ["active", "completed", "backed_out", "refund"] as const;
const PLACEMENT_LABEL: Record<(typeof PLACEMENT_STATUS)[number], string> = {
  active: "Active",
  completed: "Completed",
  backed_out: "Backed out",
  refund: "Refund",
};
const PLACEMENT_PILL: Record<(typeof PLACEMENT_STATUS)[number], string> = {
  active: "active",
  completed: "completed",
  backed_out: "no",
  refund: "closed",
};

export default async function Analytics({searchParams}: {searchParams: Promise<{days?: string}>}) {
  const selected = (await searchParams).days;
  const days = selected === "90" ? 90 : selected === "all" ? 0 : 30;

  const { db } = await requireRole(["super_admin", "admin"]);

  let unavailable = false;
  async function tally(query: PromiseLike<CountResult>) {
    const { count, error } = await query;
    if (error || count == null) unavailable = true;
    return count ?? 0;
  }

  const sub = (stage: string) =>
    tally(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", stage));
  const plc = (status: string) =>
    tally(db.from("placements").select("*", { count: "exact", head: true }).eq("status", status));

  const milestones = ["submitted", "screened", "interviewed", "offered", "placed"];
  const history = db.from("submission_funnel").select("*").eq("days", days).single();

  const [
    snapshot,
    openJobs,
    totalSubmissions,
    interviewsTotal,
    offersTotal,
    placementsTotal,
    candidatesTotal,
    clientsTotal,
    submitted,
    screening,
    interviewStage,
    offerStage,
    placedStage,
    rejected,
    plcActive,
    plcCompleted,
    plcBackedOut,
    plcRefund,
  ] = await Promise.all([
    history,
    tally(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "open")),
    tally(db.from("submissions").select("*", { count: "exact", head: true })),
    tally(db.from("interviews").select("*", { count: "exact", head: true })),
    tally(db.from("offers").select("*", { count: "exact", head: true })),
    tally(db.from("placements").select("*", { count: "exact", head: true })),
    tally(db.from("candidates").select("*", { count: "exact", head: true })),
    tally(db.from("clients").select("*", { count: "exact", head: true })),
    sub("submitted"),
    sub("screening"),
    sub("interview"),
    sub("offer"),
    sub("placed"),
    sub("rejected"),
    plc("active"),
    plc("completed"),
    plc("backed_out"),
    plc("refund"),
  ]);

  const cohort = milestones.map(step => snapshot.error ? null : Number(snapshot.data[step]));

  if (unavailable) return <div className="ws-head"><div><h1>Analytics</h1>
    <p role="alert">Some totals could not be loaded. Refresh to retry.</p></div></div>;

  const cards = [
    { l: "Open Jobs", v: openJobs, Icon: Briefcase },
    { l: "Total Submissions", v: totalSubmissions, Icon: Send },
    { l: "Interviews", v: interviewsTotal, Icon: Target },
    { l: "Offers", v: offersTotal, Icon: Clock },
    { l: "Placements", v: placementsTotal, Icon: Award },
    { l: "Candidates", v: candidatesTotal, Icon: User },
    { l: "Clients", v: clientsTotal, Icon: Building },
  ];

  const funnelCounts: Record<(typeof FUNNEL)[number], number> = {
    submitted,
    screening,
    interview: interviewStage,
    offer: offerStage,
    placed: placedStage,
    rejected,
  };

  const placementRows = [
    { k: "active" as const, v: plcActive },
    { k: "completed" as const, v: plcCompleted },
    { k: "backed_out" as const, v: plcBackedOut },
    { k: "refund" as const, v: plcRefund },
  ];
  const placementTotal = placementRows.reduce((a, r) => a + r.v, 0);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Analytics</h1>
          <p>A read-only snapshot of pipeline health across job orders, submissions, interviews and placements.</p>
        </div>
      </div>

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <span className="ic">
              <c.Icon />
            </span>
            <p className="label">{c.l}</p>
            <p className="value">{c.v}</p>
          </div>
        ))}
      </div>

      <section className="panel scroll">
        <h2>Submission conversion</h2>
        <form method="get" className="sourcing">
          <label>Applications submitted
            <select name="days" defaultValue={days || "all"}>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">Since tracking began</option>
            </select>
          </label>
          <button className="button" type="submit">Apply</button>
        </form>
        <p>Each application counts once per step, in order. Applications already open when tracking began are excluded.</p>
        {cohort.some(value => value == null) ? <p role="status">Stage history is unavailable.</p> :
          !cohort[0] ? <p>No new submissions tracked in this period.</p> :
          <table>
            <thead><tr><th>Step</th><th>Reached</th><th>From previous step</th><th>Of all submitted</th></tr></thead>
            <tbody>{milestones.map((name, index) => {
              const count = cohort[index] ?? 0;
              const previous = cohort[index - 1];
              return <tr key={name}>
                <td>{name[0].toUpperCase()+name.slice(1)}</td><td>{count}</td>
                <td>{previous ? Math.round(count * 100 / previous) + "%" : "?"}</td>
                <td>{Math.round(count * 100 / (cohort[0] || 1))}%</td>
              </tr>;
            })}</tbody>
          </table>}
      </section>

      <div className="panel scroll">
        <h2 style={{ marginTop: 0 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <TrendingUp /> Submissions by current stage
          </span>
        </h2>
        <table>
          <thead>
            <tr>
              <th>Stage</th>
              <th>Count</th>
              <th>Share of submissions</th>
            </tr>
          </thead>
          <tbody>
            {FUNNEL.map((stage) => {
              const count = funnelCounts[stage];
              return (
                <tr key={stage}>
                  <td>{FUNNEL_LABEL[stage]}</td>
                  <td>{count}</td>
                  <td>
                    {totalSubmissions ? Math.round(count * 100 / totalSubmissions) + "%" : "?"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="panel scroll">
        <h2 style={{ marginTop: 0 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <PieChart /> Placement status
          </span>
        </h2>
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Count</th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            {placementRows.map((r) => (
              <tr key={r.k}>
                <td>
                  <span className={`pill ${PLACEMENT_PILL[r.k]}`}>{PLACEMENT_LABEL[r.k]}</span>
                </td>
                <td>{r.v}</td>
                <td>{placementTotal ? `${Math.round((r.v / placementTotal) * 100)}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!placementTotal && <p>No placements recorded yet.</p>}
      </div>
    </>
  );
}
