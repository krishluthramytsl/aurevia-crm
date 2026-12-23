import { requireRole } from "@/lib/access";

type Placement = { id: string; candidate_id: string; job_order_id: string; start_date: string | null; status: string };
type Cand = { id: string; name: string };
type Job = { id: string; title: string };

const MILESTONES = [30, 90, 180];
const WINDOW = 7; // days either side of a milestone

function daysSince(d: string): number {
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
}

export default async function CheckIns() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: pl }, { data: cs }, { data: js }] = await Promise.all([
    db.from("placements").select("id,candidate_id,job_order_id,start_date,status").eq("status", "active").limit(5000),
    db.from("candidates").select("id,name").limit(100000),
    db.from("job_orders").select("id,title").limit(100000),
  ]);
  const placements = (pl as Placement[]) ?? [];
  const candName = new Map(((cs as Cand[]) ?? []).map((c) => [c.id, c.name]));
  const jobTitle = new Map(((js as Job[]) ?? []).map((j) => [j.id, j.title]));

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

      <section className="panel scroll">
        <h2>Due now ({due.length})</h2>
        {due.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Role</th><th>Milestone</th><th>Days since start</th></tr></thead>
            <tbody>
              {due.map(({ p, days, milestone }) => (
                <tr key={p.id}>
                  <td>{candName.get(p.candidate_id) || "Candidate"}</td>
                  <td>{jobTitle.get(p.job_order_id) || "Role"}</td>
                  <td><span className="pill active">{milestone}-day</span></td>
                  <td>{days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No check-ins due in the next week.</p>
        )}
      </section>
    </>
  );
}
