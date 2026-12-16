import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { tally } from "../shared";

const PILL: Record<string, string> = {
  active: "active",
  resume: "onboarding",
  interviewing: "contacted",
  placed: "completed",
  backed_out: "no",
  refund: "closed",
};

function tenure(join?: string | null): string {
  if (!join) return "—";
  const start = new Date(join);
  if (Number.isNaN(start.getTime())) return "—";
  const months = Math.max(0, Math.round((Date.now() - start.getTime()) / (30 * 86400000)));
  if (months < 1) return "<1 mo";
  if (months < 12) return `${months} mo`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? `${y}y ${m}m` : `${y}y`;
}

export default async function Candidates({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const search = (query.q ?? "").trim();

  const [active, resume, interviews, backedOut, refund] = await Promise.all([
    tally(db.from("candidates").select("*", { count: "exact", head: true }).eq("status", "active")),
    tally(db.from("candidates").select("*", { count: "exact", head: true }).eq("status", "resume")),
    tally(db.from("candidates").select("*", { count: "exact", head: true }).eq("status", "interviewing")),
    tally(db.from("candidates").select("*", { count: "exact", head: true }).eq("status", "backed_out")),
    tally(db.from("candidates").select("*", { count: "exact", head: true }).eq("status", "refund")),
  ]);

  let q = db
    .from("candidates")
    .select("id,name,status,domain,visa_status,join_date,interviews,senior_recruiter,app_recruiter")
    .order("created_at", { ascending: false })
    .limit(100);
  if (search) q = q.or(`name.ilike.%${search}%,email.ilike.%${search}%,domain.ilike.%${search}%`);
  const { data, error } = await q;
  const rows = error ? [] : data ?? [];

  const cards = [
    { l: "Active Candidates", v: active },
    { l: "Resume Updates", v: resume },
    { l: "Interviews", v: interviews },
    { l: "Backed Out", v: backedOut },
    { l: "With Refund", v: refund },
  ];

  return (
    <>
      <h1>Candidate Pipeline</h1>
      <p>Every enrolled candidate and where they are in the journey.</p>

      {query.status === "enrolled" && <div className="notice ok" role="status">Candidate enrolled into the pipeline.</div>}

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <div className="label">{c.l}</div>
            <div className="value">{c.v}</div>
          </div>
        ))}
      </div>

      <div className="ws-toolbar">
        <form className="ws-search-form" action="/crm/candidates" method="get">
          <input name="q" defaultValue={search} placeholder="Search name, email or domain…" aria-label="Search candidates" />
          <Button type="submit" className="ghost">Search</Button>
        </form>
      </div>

      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Domain</th>
              <th>Visa</th>
              <th>Join Date</th>
              <th>Interviews</th>
              <th>Senior Recruiter</th>
              <th>App Recruiter</th>
              <th>Tenure</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td><span className={`pill ${PILL[r.status] || "new"}`}>{String(r.status).replace("_", " ")}</span></td>
                <td>{r.domain || "—"}</td>
                <td>{r.visa_status || "—"}</td>
                <td>{r.join_date ? new Date(r.join_date as string).toLocaleDateString() : "—"}</td>
                <td>{r.interviews ?? 0}</td>
                <td>{r.senior_recruiter || "—"}</td>
                <td>{r.app_recruiter || "—"}</td>
                <td>{tenure(r.join_date as string | null)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No candidates yet{search ? ` for “${search}”` : ""}. Enroll one from Quick Candidate Enrollment.</p>}
      </div>
    </>
  );
}
