import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { money } from "../../shared";
import { scoreMatch } from "@/lib/match";
import { ApplicationReview } from "../../applications/review";
import { publishJob, updateJobStatus, setJobQuestions, setJobFeatured, setJobConfidential, setReferralBonus } from "../actions";

const STATUS_PILL: Record<string, string> = {
  open: "qualified",
  on_hold: "contacted",
  filled: "completed",
  closed: "closed",
};
const PRIORITY_PILL: Record<string, string> = {
  high: "no",
  medium: "contacted",
  low: "active",
};
const STAGE_PILL: Record<string, string> = {
  submitted: "new",
  screening: "contacted",
  interview: "onboarding",
  offer: "qualified",
  rejected: "no",
  placed: "completed",
};
const TYPE_LABEL: Record<string, string> = {
  fulltime: "Full-time",
  contract: "Contract",
  contract_to_hire: "Contract-to-hire",
};
const STATUSES = ["open", "on_hold", "filled", "closed"] as const;

function rateRange(min: number | null, max: number | null): string {
  if (min != null && max != null) return `${money(min)}–${money(max)}`;
  if (min != null) return `${money(min)}+`;
  if (max != null) return `up to ${money(max)}`;
  return "—";
}

export default async function JobDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { id }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const { data: job } = await db
    .from("job_orders")
    .select("id,client_id,title,location,employment_type,openings,min_rate,max_rate,status,description,priority,created_at,screening_questions,featured,confidential,referral_bonus")
    .eq("id", id)
    .maybeSingle();

  if (!job) {
    return (
      <div className="ws-head">
        <div>
          <h1>Job order not found</h1>
          <p>This requisition may have been removed, or the staffing module is not set up yet.</p>
        </div>
        <Button asChild className="ghost"><Link href="/crm/jobs">← Back to Job Orders</Link></Button>
      </div>
    );
  }

  const [listing, applications, clientRes, subsRes, activityRes] = await Promise.all([
    db.from("job_orders").select("public_summary").eq("id",id).single(),
    db.from("job_applications").select("applicant,applicant_name,note,created_at,status,feedback,revision").eq("job_id",id).order("created_at",{ascending:false}),
    job.client_id ? db.from("clients").select("id,name").eq("id", job.client_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("submissions").select("id,candidate_id,stage,rate,created_at").eq("job_order_id", id).order("created_at", { ascending: false }),
    db.from("activities").select("id,kind,body,created_at").eq("entity_type", "job_order").eq("entity_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  const client = clientRes.data as { id: string; name: string } | null;
  const subs = subsRes.error ? [] : subsRes.data ?? [];
  const activity = activityRes.error ? [] : activityRes.data ?? [];

  // Resolve candidate names for submissions (degrades gracefully).
  const candIds = [...new Set(subs.map((s) => s.candidate_id as string).filter(Boolean))];
  const candNames = new Map<string, string>();
  if (candIds.length) {
    const { data: cs } = await db.from("candidates").select("id,name").in("id", candIds);
    for (const c of cs ?? []) candNames.set(c.id as string, c.name as string);
  }

  // Auto-longlist: score CRM candidates against this role (suggestions only).
  const matchJob = { title: job.title as string, description: (job.description as string | null) ?? null, location: (job.location as string | null) ?? null };
  const { data: pool } = await db
    .from("candidates")
    .select("id,name,domain,visa_status,timezone,status")
    .limit(300);
  const alreadyIn = new Set(candIds);
  const longlist = (pool ?? [])
    .map((c) => ({ c, m: scoreMatch(matchJob, { domain: c.domain as string | null, visa_status: c.visa_status as string | null, location: c.timezone as string | null }) }))
    .filter((x) => x.m.score > 0 && !alreadyIn.has(x.c.id as string))
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, 10);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{job.title}</h1>
          <p>
            <span className={`pill ${STATUS_PILL[job.status] || "new"}`}>{String(job.status).replace("_", " ")}</span>
            <span className={`pill ${PRIORITY_PILL[job.priority] || "new"}`} style={{ marginLeft: "0.5rem" }}>{job.priority} priority</span>
            {client ? <> · <Link className="text-link" href={`/crm/clients/${client.id}`}>{client.name}</Link></> : ""}
          </p>
        </div>
        <Button asChild className="ghost"><Link href="/crm/jobs">← Back to Job Orders</Link></Button>
      </div>

      {query.status === "status-updated" && <div className="notice ok" role="status">Job status updated.</div>}
      {query.status === "status-error" && <div className="notice err" role="alert">Could not update the status.</div>}

      <div className="metric-grid">
        <div className="metric"><p className="label">Openings</p><p className="value">{job.openings ?? 0}</p></div>
        <div className="metric"><p className="label">Rate</p><p className="value" style={{ fontSize: "1.6rem" }}>{rateRange(job.min_rate as number | null, job.max_rate as number | null)}</p></div>
        <div className="metric"><p className="label">Type</p><p className="value" style={{ fontSize: "1.6rem" }}>{TYPE_LABEL[job.employment_type] || job.employment_type}</p></div>
        <div className="metric"><p className="label">Location</p><p className="value" style={{ fontSize: "1.6rem" }}>{job.location || "—"}</p></div>
      </div>

      <div className="panel">
        <h2>Update Status</h2>
        <form className="form inline" action={updateJobStatus}>
          <input type="hidden" name="id" value={id} />
          <label>
            Status
            <select name="status" defaultValue={job.status}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </label>
          <Button type="submit">Save</Button>
        </form>
        {query.status === "featured-saved" && <p role="status">Promotion updated.</p>}
        {query.status === "confidential-saved" && <p role="status">Confidential posting updated.</p>}
        <form className="form inline" action={setJobFeatured} style={{ marginTop: "0.8rem" }}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="on" value={job.featured ? "0" : "1"} />
          <Button type="submit" className="ghost">{job.featured ? "Remove from featured" : "Feature on job board"}</Button>
        </form>
        <form className="form inline" action={setJobConfidential} style={{ marginTop: "0.5rem" }}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="on" value={job.confidential ? "0" : "1"} />
          <Button type="submit" className="ghost">{job.confidential ? "Reveal title on board" : "Post confidentially (mask title)"}</Button>
        </form>
        {query.status === "bonus-saved" && <p role="status">Referral bonus updated.</p>}
        <form className="form inline" action={setReferralBonus} style={{ marginTop: "0.5rem", display: "flex", gap: "0.4rem", alignItems: "flex-end" }}>
          <input type="hidden" name="id" value={id} />
          <label>Referral bonus (₹)<input name="bonus" type="number" min={0} max={100000000} step={500} defaultValue={(job.referral_bonus as number | null) ?? 0} /></label>
          <Button type="submit" className="ghost">Save bonus</Button>
        </form>
      </div>

      <div className="panel">
        <h2>Auto-longlist</h2>
        <p style={{ color: "var(--ws-muted)", marginTop: 0, fontSize: "0.9rem" }}>
          Top CRM candidates scored against this role by domain, work authorization and keyword overlap. Suggestions only — review before submitting.
        </p>
        {longlist.length ? (
          <div className="scroll">
            <table>
              <thead><tr><th>Candidate</th><th>Score</th><th>Why</th><th></th></tr></thead>
              <tbody>
                {longlist.map(({ c, m }) => (
                  <tr key={c.id as string}>
                    <td>{c.name as string}{c.domain ? <span style={{ color: "var(--ws-muted)" }}> · {c.domain as string}</span> : null}</td>
                    <td><span className={`pill ${m.score >= 60 ? "completed" : m.score >= 30 ? "qualified" : "contacted"}`}>{m.score}</span></td>
                    <td style={{ fontSize: "0.85rem" }}>{m.reasons.slice(0, 3).join(", ") || "—"}</td>
                    <td><Link className="text-link" href={`/crm/talent-pool?candidate=${c.id}`}>Add to pool</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No matching candidates found in the CRM yet.</p>
        )}
      </div>

      <section className="panel">
        <h2>Website listing</h2>
        {listing.error ? <p>Publishing is unavailable.</p> : <>
          <p>{listing.data?.public_summary && job.status==="open" && job.openings>0 ? "Published" : "Hidden"} &middot; Only open positions with openings appear on the <Link href="/jobs">job board</Link>.</p>
          <form action={publishJob} className="sourcing">
            <label>Public description (clear to unpublish)
              <textarea name="summary" rows={4} maxLength={4000} defaultValue={listing.data?.public_summary ?? ""}/>
            </label>
            <Button name="id" value={id}>Save listing</Button>
          </form>
        </>}
      </section>

      <section className="panel">
        <h2>Screening questions</h2>
        <p>Up to 10, one per line. Shown on the public apply form; answers arrive inside each application.</p>
        {query.status === "questions-saved" && <p role="status">Screening questions saved.</p>}
        <form action={setJobQuestions} className="sourcing">
          <input type="hidden" name="id" value={id} />
          <label>
            Questions (one per line)
            <textarea name="questions" rows={4} maxLength={3200} defaultValue={(job.screening_questions as string[] | null ?? []).join("\n")} />
          </label>
          <Button>Save questions</Button>
        </form>
      </section>

      <section className="panel">
        <h2>Website applications</h2>
        {query.status==="reviewed" && <p role="status">Update sent to the candidate.</p>}
        {query.status==="review-error" && <p role="alert">Update failed. Refresh and check the latest review.</p>}
        {applications.error ? <p>Applications unavailable.</p> : !applications.data?.length ? <p>No applications yet.</p> :
          applications.data.map(a=><ApplicationReview key={a.applicant+a.revision} application={{...a,job_id:id}}/>)}
      </section>

      {job.description && (
        <div className="panel">
          <h2>Description</h2>
          <p style={{ color: "var(--ws-muted)", margin: 0, whiteSpace: "pre-wrap" }}>{job.description}</p>
        </div>
      )}

      <div className="panel scroll">
        <h2>Submissions</h2>
        <table>
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Stage</th>
              <th>Rate</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id}>
                <td>{candNames.get(s.candidate_id as string) || String(s.candidate_id).slice(0, 8)}</td>
                <td><span className={`pill ${STAGE_PILL[s.stage] || "new"}`}>{s.stage}</span></td>
                <td>{s.rate != null ? money(s.rate as number) : "—"}</td>
                <td>{s.created_at ? new Date(s.created_at as string).toLocaleDateString() : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!subs.length && <p>No candidates submitted to this job order yet.</p>}
      </div>

      <div className="panel">
        <h2>Activity</h2>
        {activity.length ? (
          <ul className="timeline">
            {activity.map((a) => (
              <li className="timeline-item" key={a.id}>
                <div className="timeline-top">
                  <span className="timeline-kind">{String(a.kind).replace("_", " ")}</span>
                  <span className="timeline-time">{a.created_at ? new Date(a.created_at as string).toLocaleString() : ""}</span>
                </div>
                {a.body ? <p>{a.body}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p>No activity logged yet.</p>
        )}
      </div>
    </>
  );
}
