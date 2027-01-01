import Link from "next/link";
import { requireRole } from "@/lib/access";
import { scoreMatch } from "@/lib/match";

type Job = { id: string; title: string; description: string | null; location: string | null };
type Candidate = { id: string; name: string; domain: string | null; visa_status: string | null };

export default async function MatchOverview() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: jData }, { data: cData }, { data: silverData }, { data: placedData }] = await Promise.all([
    db.from("job_orders").select("id,title,description,location").eq("status", "open").order("created_at", { ascending: false }).limit(500),
    db.from("candidates").select("id,name,domain,visa_status").limit(100000),
    // Silver medallists: client-endorsed but not placed — strong candidates to re-surface for open roles.
    db.from("submissions")
      .select("candidate_id,client_decision,client_rating,candidates(name),job_orders(title)")
      .or("client_rating.gte.4,client_decision.in.(shortlisted,interview)")
      .neq("stage", "placed")
      .limit(500),
    db.from("submissions").select("candidate_id").eq("stage", "placed").limit(100000),
  ]);
  const jobs = (jData as Job[]) ?? [];
  const candidates = (cData as Candidate[]) ?? [];

  type Silver = { candidate_id: string; client_decision: string | null; client_rating: number | null; candidates: { name: string } | null; job_orders: { title: string } | null };
  const placed = new Set(((placedData as { candidate_id: string }[]) ?? []).map((r) => r.candidate_id));
  const silverBest = new Map<string, Silver>();
  for (const s of (silverData as unknown as Silver[]) ?? []) {
    if (placed.has(s.candidate_id)) continue;
    const prev = silverBest.get(s.candidate_id);
    if (!prev || (s.client_rating ?? 0) > (prev.client_rating ?? 0)) silverBest.set(s.candidate_id, s);
  }
  const silver = [...silverBest.values()];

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

      <section className="panel scroll">
        <h2 style={{ marginTop: 0 }}>Silver medallists</h2>
        <p style={{ marginTop: 0, color: "var(--ws-muted)" }}>Candidates a client rated highly or shortlisted but who were not placed. Re-engage them for open roles.</p>
        {silver.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Impressed on</th><th>Signal</th><th /></tr></thead>
            <tbody>
              {silver.map((s) => (
                <tr key={s.candidate_id}>
                  <td>{s.candidates?.name ?? "—"}</td>
                  <td>{s.job_orders?.title ?? "—"}</td>
                  <td>{s.client_rating ? `${s.client_rating}★` : s.client_decision}</td>
                  <td><Link href={`/crm/candidates?q=${encodeURIComponent(s.candidates?.name ?? "")}`}>Open candidate</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No silver medallists yet.</p>
        )}
      </section>
    </>
  );
}
