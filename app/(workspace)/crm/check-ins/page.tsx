import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { logCheckIn } from "./actions";

type Placement = { id: string; candidate_id: string; job_order_id: string; start_date: string | null; status: string };
type Cand = { id: string; name: string };
type Job = { id: string; title: string };
type Logged = { placement_id: string; milestone: number; sentiment: string; note: string | null; created_at: string };

const SENTIMENT: Record<string, string> = { good: "Good", ok: "OK", at_risk: "At risk" };

const MILESTONES = [30, 90, 180];
const WINDOW = 7; // days either side of a milestone

function daysSince(d: string): number {
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
}

export default async function CheckIns({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: pl }, { data: cs }, { data: js }, { data: lg }] = await Promise.all([
    db.from("placements").select("id,candidate_id,job_order_id,start_date,status").eq("status", "active").limit(5000),
    db.from("candidates").select("id,name").limit(100000),
    db.from("job_orders").select("id,title").limit(100000),
    db.from("check_ins").select("placement_id,milestone,sentiment,note,created_at").order("created_at", { ascending: false }).limit(200),
  ]);
  const placements = (pl as Placement[]) ?? [];
  const candName = new Map(((cs as Cand[]) ?? []).map((c) => [c.id, c.name]));
  const jobTitle = new Map(((js as Job[]) ?? []).map((j) => [j.id, j.title]));
  const logged = (lg as Logged[]) ?? [];

  const due = placements
    .filter((p) => p.start_date)
    .map((p) => {
      const d = daysSince(p.start_date!);
      const milestone = MILESTONES.find((m) => Math.abs(d - m) <= WINDOW);
      return milestone ? { p, days: d, milestone } : null;
    })
    .filter((x): x is { p: Placement; days: number; milestone: number } => x !== null)
    .sort((a, b) => a.milestone - b.milestone);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Post-hire check-ins</h1>
          <p>Active placements within a week of their 30 / 90 / 180-day milestone. Reach out and log a review.</p>
        </div>
      </div>
      {status === "logged" && <div className="notice ok" role="status">Check-in logged.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not log. Try again.</div>}

      <section className="panel scroll">
        <h2>Due now ({due.length})</h2>
        {due.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Role</th><th>Milestone</th><th>Days</th><th>Log check-in</th></tr></thead>
            <tbody>
              {due.map(({ p, days, milestone }) => (
                <tr key={p.id}>
                  <td>{candName.get(p.candidate_id) || "Candidate"}</td>
                  <td>{jobTitle.get(p.job_order_id) || "Role"}</td>
                  <td><span className="pill active">{milestone}-day</span></td>
                  <td>{days}</td>
                  <td>
                    <form action={logCheckIn} style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                      <input type="hidden" name="placement_id" value={p.id} />
                      <input type="hidden" name="milestone" value={milestone} />
                      <select name="sentiment" defaultValue="good" aria-label="Sentiment">
                        <option value="good">Good</option>
                        <option value="ok">OK</option>
                        <option value="at_risk">At risk</option>
                      </select>
                      <input name="note" maxLength={4000} placeholder="Note (optional)" style={{ width: "12rem" }} />
                      <Button type="submit" className="ghost">Log</Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No check-ins due in the next week.</p>
        )}
      </section>

      <section className="panel scroll">
        <h2>Recent check-ins</h2>
        {logged.length ? (
          <table>
            <thead><tr><th>When</th><th>Candidate</th><th>Milestone</th><th>Sentiment</th><th>Note</th></tr></thead>
            <tbody>
              {logged.map((l, i) => {
                const p = placements.find((x) => x.id === l.placement_id);
                return (
                  <tr key={i}>
                    <td>{new Date(l.created_at).toLocaleDateString()}</td>
                    <td>{p ? candName.get(p.candidate_id) || "Candidate" : "—"}</td>
                    <td>{l.milestone}-day</td>
                    <td><span className={`pill ${l.sentiment === "at_risk" ? "" : "active"}`}>{SENTIMENT[l.sentiment] ?? l.sentiment}</span></td>
                    <td>{l.note || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>No check-ins logged yet.</p>
        )}
      </section>
    </>
  );
}
