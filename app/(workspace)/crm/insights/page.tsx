import { requireRole } from "@/lib/access";

type Nudge = { level: "warn" | "info"; text: string };

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export default async function Insights() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const soon = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  async function count(q: PromiseLike<{ count: number | null }>): Promise<number> {
    try {
      const { count: c } = await q;
      return c ?? 0;
    } catch {
      return 0;
    }
  }

  const [staleJobs, stuckSubs, idleInterview, endingSoon, prospects] = await Promise.all([
    count(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "open").lt("created_at", daysAgoIso(30))),
    count(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "screening").lt("created_at", daysAgoIso(14))),
    count(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "interview").lt("created_at", daysAgoIso(10))),
    count(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "active").not("end_date", "is", null).lte("end_date", soon)),
    count(db.from("clients").select("*", { count: "exact", head: true }).eq("status", "prospect")),
  ]);

  const nudges: Nudge[] = [];
  if (staleJobs > 0) nudges.push({ level: "warn", text: `${staleJobs} open job order(s) are older than 30 days — review or close them.` });
  if (stuckSubs > 0) nudges.push({ level: "warn", text: `${stuckSubs} submission(s) stuck in screening for 14+ days — chase or advance.` });
  if (idleInterview > 0) nudges.push({ level: "warn", text: `${idleInterview} candidate(s) sat at interview stage for 10+ days — collect feedback.` });
  if (endingSoon > 0) nudges.push({ level: "info", text: `${endingSoon} active placement(s) end within 14 days — plan renewal or redeployment.` });
  if (prospects > 0) nudges.push({ level: "info", text: `${prospects} prospect client(s) with no active status — follow up to convert.` });

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Insights</h1>
          <p>Rule-based nudges from your live pipeline. Act on the warnings first.</p>
        </div>
      </div>

      {nudges.length ? (
        nudges.map((n, i) => (
          <div key={i} className={`notice ${n.level === "warn" ? "err" : ""}`} role={n.level === "warn" ? "alert" : "note"}>
            {n.text}
          </div>
        ))
      ) : (
        <div className="notice ok" role="status">All clear — no nudges right now.</div>
      )}
    </>
  );
}
