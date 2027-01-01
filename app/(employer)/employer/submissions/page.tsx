import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { reviewSubmission } from "../actions";

export const metadata = { title: "Submitted candidates" };

const DEC_PILL: Record<string, string> = { pending: "new", shortlisted: "qualified", interview: "contacted", declined: "closed" };

// Supabase embedded to-one may arrive as object or 1-element array.
function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

export default async function EmployerSubmissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, q] = await Promise.all([requireRole(["employer"]), searchParams]);
  const { data } = await db
    .from("submissions")
    .select("id,stage,rate,client_decision,client_rating,client_feedback,created_at,job:job_orders(title),candidate:candidates(name,domain)")
    .order("created_at", { ascending: false })
    .limit(300);
  const rows = data ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Submitted candidates</h1>
          <p>Candidates our recruiters put forward for your roles. Shortlist, rate, request an interview or decline.</p>
        </div>
        <Link className="text-link" href="/employer">← Dashboard</Link>
      </div>
      {q.status === "saved" && <div className="notice ok" role="status">Review saved.</div>}
      {q.status === "error" && <div className="notice err" role="alert">Could not save the review.</div>}

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Role</th><th>Your decision</th><th>Review</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const cand = one<{ name?: string; domain?: string | null }>(r.candidate);
                const job = one<{ title?: string }>(r.job);
                const dec = (r.client_decision as string) || "pending";
                return (
                  <tr key={r.id as string}>
                    <td>{cand?.name || "—"}{cand?.domain ? <span style={{ color: "var(--ws-muted)" }}> · {cand.domain}</span> : null}</td>
                    <td>{job?.title || "—"}</td>
                    <td>
                      <span className={`pill ${DEC_PILL[dec] || "new"}`}>{dec}</span>
                      {r.client_rating ? <span style={{ marginLeft: "0.4rem" }}>{"★".repeat(r.client_rating as number)}</span> : null}
                    </td>
                    <td>
                      <form className="form inline" action={reviewSubmission} style={{ gap: "0.3rem", flexWrap: "wrap", alignItems: "center" }}>
                        <input type="hidden" name="id" value={r.id as string} />
                        <select name="decision" defaultValue={dec} aria-label="Decision">
                          <option value="pending">pending</option>
                          <option value="shortlisted">shortlist</option>
                          <option value="interview">request interview</option>
                          <option value="declined">decline</option>
                        </select>
                        <select name="rating" defaultValue={String(r.client_rating ?? 0)} aria-label="Rating">
                          <option value="0">☆</option>
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                          <option value="5">5</option>
                        </select>
                        <input name="feedback" maxLength={2000} placeholder="Feedback" defaultValue={(r.client_feedback as string) ?? ""} style={{ width: "10rem" }} />
                        <Button type="submit" className="ghost">Save</Button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>No candidates submitted yet. Once recruiters submit for your roles, they appear here.</p>
        )}
      </section>
    </>
  );
}
