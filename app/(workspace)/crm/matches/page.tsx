import Link from "next/link";
import { requireRole } from "@/lib/access";
import { scoreMatch } from "@/lib/match";

type Job = { id: string; title: string; description: string | null; location: string | null; status: string };
type Candidate = { id: string; name: string; domain: string | null; visa_status: string | null };

export default async function Matches({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const [{ db }, { job: jobId }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);

  const { data: jobsData } = await db
    .from("job_orders")
    .select("id,title,description,location,status")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(500);
  const jobs = (jobsData as Job[]) ?? [];
  const selected = jobs.find((j) => j.id === jobId) ?? null;

  let ranked: { cand: Candidate; score: number; reasons: string[]; gaps: string[] }[] = [];
  if (selected) {
    const { data: cData } = await db.from("candidates").select("id,name,domain,visa_status").limit(100000);
    const candidates = (cData as Candidate[]) ?? [];
    ranked = candidates
      .map((cand) => {
        const { score, reasons, gaps } = scoreMatch(selected, { domain: cand.domain, visa_status: cand.visa_status });
        return { cand, score, reasons, gaps };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50);
  }

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Candidate matches</h1>
          <p>Deterministic match score by skill, location and work authorisation. Advisory only — no auto-reject.</p>
        </div>
      </div>

      <div className="notice" role="note">
        Match scores are advisory only. They rank, never decide — a human reviews every candidate before any outcome.
      </div>

      <form method="get" className="panel" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <select name="job" defaultValue={jobId ?? ""} style={{ flex: 1, minWidth: 240 }} aria-label="Job">
          <option value="" disabled>Select an open job…</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <button type="submit" className="btn-primary">Find matches</button>
      </form>

      {!jobs.length && <div className="panel"><p>No open jobs to match against.</p></div>}

      {selected && (
        <section className="panel scroll">
          <h2>Top matches for “{selected.title}”</h2>
          {ranked.length ? (
            <table>
              <thead><tr><th>Candidate</th><th>Score</th><th>Why</th><th>Gaps</th></tr></thead>
              <tbody>
                {ranked.map(({ cand, score, reasons, gaps }) => (
                  <tr key={cand.id}>
                    <td><Link href="/crm/candidates">{cand.name}</Link></td>
                    <td><strong>{score}</strong>/100</td>
                    <td style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>{reasons.join(" · ")}</td>
                    <td style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>{gaps.length ? gaps.join(", ") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No candidates score above zero. Add skill keywords to candidate domains.</p>
          )}
        </section>
      )}
    </>
  );
}
