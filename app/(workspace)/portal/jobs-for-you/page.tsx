import Link from "next/link";
import { requireRole } from "@/lib/access";
import { scoreMatch } from "@/lib/match";

type Pref = { title: string; location: string; work_mode: string };
type OpenJob = { id: string; title: string; location: string | null; employment_type: string; summary: string | null };

export default async function JobsForYou() {
  const { db, profile } = await requireRole(["user"]);
  const [{ data: prefData }, { data: jobData }] = await Promise.all([
    db.from("job_preferences").select("title,location,work_mode").eq("candidate", profile.id).maybeSingle(),
    db.rpc("list_open_jobs"),
  ]);
  const pref = prefData as Pref | null;
  const jobs = (jobData as OpenJob[]) ?? [];

  // Use the candidate's preferred title + work mode as their "skills" signal.
  const domain = pref ? `${pref.title} ${pref.work_mode}` : "";
  const ranked = pref
    ? jobs
        .map((j) => {
          const { score, reasons } = scoreMatch(
            { title: j.title, description: j.summary, location: j.location },
            { domain, visa_status: null, location: pref.location }
          );
          return { job: j, score, reasons };
        })
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 30)
    : [];

  return (
    <>
      <h1>Jobs for you</h1>
      <p>Open roles ranked against your job preferences.</p>

      {!pref && (
        <div className="notice" role="status">
          Set your <Link href="/portal/profile">job preferences</Link> to see matches.
        </div>
      )}

      {pref && (
        <section className="panel scroll">
          {ranked.length ? (
            <table>
              <thead><tr><th>Role</th><th>Location</th><th>Match</th><th>Why</th></tr></thead>
              <tbody>
                {ranked.map(({ job, score, reasons }) => (
                  <tr key={job.id}>
                    <td><Link href="/jobs">{job.title}</Link></td>
                    <td>{job.location || "—"}</td>
                    <td><strong>{score}</strong>/100</td>
                    <td style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>{reasons.join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No matching open roles right now. Check back soon.</p>
          )}
        </section>
      )}
    </>
  );
}
