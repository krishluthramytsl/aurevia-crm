import Link from "next/link";
import { requireRole } from "@/lib/access";
import { scoreMatch } from "@/lib/match";

type Job = { id: string; title: string; description: string | null; location: string | null };
type Candidate = { id: string; name: string; domain: string | null; visa_status: string | null };

export default async function MatchOverview() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: jData }, { data: cData }] = await Promise.all([
    db.from("job_orders").select("id,title,description,location").eq("status", "open").order("created_at", { ascending: false }).limit(500),
    db.from("candidates").select("id,name,domain,visa_status").limit(100000),
  ]);
  const jobs = (jData as Job[]) ?? [];
  const candidates = (cData as Candidate[]) ?? [];

  const rows = jobs.map((job) => {
    let best: { cand: Candidate; score: number } | null = null;
    for (const cand of candidates) {
      const { score } = scoreMatch(job, { domain: cand.domain, visa_status: cand.visa_status });
      if (score > 0 && (!best || score > best.score)) best = { cand, score };
    }
    return { job, best };
  });

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Match overview</h1>
          <p>Best candidate for each open role. Advisory only.</p>
        </div>
      </div>

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Role</th><th>Top candidate</th><th>Score</th><th /></tr></thead>
            <tbody>
              {rows.map(({ job, best }) => (
                <tr key={job.id}>
                  <td>{job.title}</td>
                  <td>{best ? best.cand.name : <span style={{ color: "var(--ws-muted)" }}>no match</span>}</td>
                  <td>{best ? `${best.score}/100` : "—"}</td>
                  <td><Link href={`/crm/matches?job=${job.id}`}>See all</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No open roles.</p>
        )}
      </section>
    </>
  );
}
