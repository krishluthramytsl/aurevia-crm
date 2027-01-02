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
  const ids = rows.map((r) => r.id as string);

  // Feedback timeline + agency-shared documents for these submissions (RLS
  // restricts both to the employer's own company).
  type Fb = { submission_id: string; decision: string; rating: number | null; feedback: string | null; created_at: string };
  type Doc = { submission_id: string; label: string; url: string; created_at: string };
  const [fbRes, docRes] = ids.length
    ? await Promise.all([
        db.from("submission_feedback").select("submission_id,decision,rating,feedback,created_at").in("submission_id", ids).order("created_at", { ascending: false }),
        db.from("submission_shared_docs").select("submission_id,label,url,created_at").in("submission_id", ids).order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];
  const fbBy = new Map<string, Fb[]>();
  for (const f of ((fbRes.data as Fb[]) ?? [])) (fbBy.get(f.submission_id) ?? fbBy.set(f.submission_id, []).get(f.submission_id)!).push(f);
  const docBy = new Map<string, Doc[]>();
  for (const d of ((docRes.data as Doc[]) ?? [])) (docBy.get(d.submission_id) ?? docBy.set(d.submission_id, []).get(d.submission_id)!).push(d);
  const DEC_LABEL: Record<string, string> = { pending: "Pending", shortlisted: "Shortlisted", interview: "Interview requested", declined: "Declined" };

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
            <thead><tr><th>Candidate</th><th>Role</th><th>Your decision</th><th>Review</th><th>History &amp; docs</th></tr></thead>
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
                    <td>
                      {(() => {
                        const fb = fbBy.get(r.id as string) ?? [];
                        const dl = docBy.get(r.id as string) ?? [];
                        if (!fb.length && !dl.length) return <span style={{ color: "var(--ws-muted)" }}>—</span>;
                        return (
                          <details>
                            <summary>{fb.length} update{fb.length === 1 ? "" : "s"} · {dl.length} doc{dl.length === 1 ? "" : "s"}</summary>
                            {fb.length > 0 && (
                              <ol style={{ margin: "0.4rem 0", paddingLeft: "1.1rem" }}>
                                {fb.map((f, i) => (
                                  <li key={i} style={{ fontSize: "0.82rem" }}>
                                    <strong>{DEC_LABEL[f.decision] ?? f.decision}</strong>{f.rating != null ? ` · ${f.rating}/5` : ""}
                                    {" "}<time dateTime={f.created_at} style={{ color: "var(--ws-muted)" }}>{new Date(f.created_at).toLocaleDateString()}</time>
                                    {f.feedback ? <div style={{ color: "var(--ws-muted)" }}>{f.feedback}</div> : null}
                                  </li>
                                ))}
                              </ol>
                            )}
                            {dl.length > 0 && (
                              <ul style={{ margin: "0.4rem 0", paddingLeft: "1.1rem" }}>
                                {dl.map((d, i) => (
                                  <li key={i} style={{ fontSize: "0.82rem" }}>
                                    <a href={d.url} target="_blank" rel="noopener noreferrer">{d.label}</a>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </details>
                        );
                      })()}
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
