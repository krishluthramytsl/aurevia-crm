import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { money } from "../../shared";
import { scoreMatch } from "@/lib/match";
import { ApplicationReview } from "../../applications/review";
import { publishJob, updateJobStatus, setJobQuestions, setJobFeatured, setJobConfidential, setReferralBonus, setJobSkill, removeJobSkill, addTeamMember, removeTeamMember } from "../actions";

type JobSkill = { term_id: string; weight: number; required: boolean; taxonomy_terms: { name: string } | { name: string }[] | null };
type TeamRow = { member: string; team_role: string; profiles: { full_name: string | null } | { full_name: string | null }[] | null };
type Version = { id: number; snapshot: Record<string, unknown>; changed_by: string | null; created_at: string };
function oneOf<T>(v: T | T[] | null | undefined): T | undefined { return Array.isArray(v) ? v[0] : (v ?? undefined); }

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

  const [skillRes, teamRes, versionRes, termRes, staffRes] = await Promise.all([
    db.from("job_skills").select("term_id,weight,required,taxonomy_terms(name)").eq("job_order_id", id),
    db.from("hiring_team").select("member,team_role,profiles(full_name)").eq("job_order_id", id),
    db.from("job_versions").select("id,snapshot,changed_by,created_at").eq("job_order_id", id).order("created_at", { ascending: false }).limit(20),
    db.from("taxonomy_terms").select("id,name").eq("kind", "skill").eq("active", true).order("name").limit(500),
    db.from("profiles").select("id,full_name").in("role", ["admin", "super_admin"]).limit(200),
  ]);
  const jobSkills = (skillRes.data as JobSkill[]) ?? [];
  const team = (teamRes.data as TeamRow[]) ?? [];
  const versions = (versionRes.data as Version[]) ?? [];
  const skillTerms = (termRes.data as { id: string; name: string }[]) ?? [];
  const staff = (staffRes.data as { id: string; full_name: string | null }[]) ?? [];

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
        <h2>Required skills</h2>
        {query.status === "skill-saved" && <p role="status">Skills updated.</p>}
        {jobSkills.length ? <ul>{jobSkills.map(s => (
          <li key={s.term_id}>{oneOf(s.taxonomy_terms)?.name ?? "—"} · weight {s.weight}{s.required && " · required"}
            {" "}<form style={{ display: "inline" }} action={removeJobSkill}><input type="hidden" name="id" value={id} /><input type="hidden" name="term_id" value={s.term_id} /><button className="text-link" type="submit">×</button></form>
          </li>))}</ul> : <p>No skills tagged.</p>}
        {skillTerms.length ? <form className="form inline" action={setJobSkill} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end", flexWrap: "wrap" }}>
          <input type="hidden" name="id" value={id} />
          <label>Skill<select name="term_id" required defaultValue=""><option value="" disabled>Choose</option>{skillTerms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label>Weight<input type="number" name="weight" min={1} max={5} defaultValue={1} /></label>
          <label style={{ flexDirection: "row", gap: "0.3rem", alignItems: "center" }}><input type="checkbox" name="required" value="1" style={{ width: "auto" }} /> Required</label>
          <Button type="submit" className="ghost">Add skill</Button>
        </form> : <p>No skill taxonomy configured.</p>}
      </section>

      <section className="panel">
        <h2>Hiring team</h2>
        {query.status === "team-saved" && <p role="status">Hiring team updated.</p>}
        {team.length ? <ul>{team.map(t => (
          <li key={t.member}>{oneOf(t.profiles)?.full_name ?? String(t.member).slice(0, 8)} · {t.team_role.replace("_", " ")}
            {" "}<form style={{ display: "inline" }} action={removeTeamMember}><input type="hidden" name="id" value={id} /><input type="hidden" name="member" value={t.member} /><button className="text-link" type="submit">×</button></form>
          </li>))}</ul> : <p>No one assigned.</p>}
        <form className="form inline" action={addTeamMember} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end", flexWrap: "wrap" }}>
          <input type="hidden" name="id" value={id} />
          <label>Member<select name="member" required defaultValue=""><option value="" disabled>Choose staff</option>{staff.map(s => <option key={s.id} value={s.id}>{s.full_name || s.id.slice(0, 8)}</option>)}</select></label>
          <label>Role<select name="team_role" defaultValue="recruiter"><option value="owner">Owner</option><option value="recruiter">Recruiter</option><option value="coordinator">Coordinator</option><option value="hiring_manager">Hiring manager</option></select></label>
          <Button type="submit" className="ghost">Add member</Button>
        </form>
      </section>

      {versions.length > 0 && <section className="panel scroll">
        <h2>Edit history</h2>
        <table>
          <thead><tr><th>When</th><th>Title</th><th>Status</th><th>Rate</th></tr></thead>
          <tbody>{versions.map(v => (
            <tr key={v.id}>
              <td>{new Date(v.created_at).toLocaleString("en-IN")}</td>
              <td>{String(v.snapshot.title ?? "—")}</td>
              <td>{String(v.snapshot.status ?? "—")}</td>
              <td>{v.snapshot.min_rate != null ? money(Number(v.snapshot.min_rate)) : "—"}</td>
            </tr>))}</tbody>
        </table>
      </section>}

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
