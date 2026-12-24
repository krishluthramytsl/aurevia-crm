import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { scoreJobPosting } from "@/lib/scam";
import { setModeration } from "./actions";

type Job = {
  id: string;
  title: string;
  location: string | null;
  status: string;
  moderation: string;
  moderation_note: string | null;
  description: string | null;
};

const RISK_PILL: Record<string, string> = { high: "no", medium: "maybe", low: "active" };

const TABS = ["flagged", "all", "removed"] as const;

export default async function JobModeration({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tab?: string }>;
}) {
  const [{ db }, query] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const tab = (TABS as readonly string[]).includes(query.tab ?? "") ? query.tab! : "flagged";

  let q = db
    .from("job_orders")
    .select("id,title,location,status,moderation,moderation_note,description")
    .order("created_at", { ascending: false })
    .limit(500);
  if (tab === "flagged") q = q.eq("moderation", "flagged");
  if (tab === "removed") q = q.eq("moderation", "removed");
  const { data } = await q;
  const jobs = (data as Job[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Job moderation</h1>
          <p>Flag or remove job orders that break policy. Removed jobs stay in the record with a note.</p>
        </div>
      </div>
      {query.status === "done" && <div className="notice ok" role="status">Moderation updated.</div>}
      {query.status === "error" && <div className="notice err" role="alert">Could not update.</div>}

      <div className="ws-toolbar">
        <div className="seg">
          {TABS.map((t) => (
            <a key={t} href={`/crm/job-moderation?tab=${t}`} className={tab === t ? "active" : ""}>
              {t === "all" ? "All" : t === "flagged" ? "Flagged" : "Removed"}
            </a>
          ))}
        </div>
      </div>

      <section className="panel scroll">
        {jobs.length ? (
          <table>
            <thead><tr><th>Title</th><th>Location</th><th>Status</th><th>Scam risk</th><th>Moderation</th><th>Action</th></tr></thead>
            <tbody>
              {jobs.map((j) => {
                const scam = scoreJobPosting({ title: j.title, description: j.description });
                return (
                <tr key={j.id}>
                  <td>{j.title}</td>
                  <td>{j.location || "—"}</td>
                  <td><span className={`pill ${j.status}`}>{j.status}</span></td>
                  <td>
                    <span className={`pill ${RISK_PILL[scam.risk]}`} title={scam.signals.map((s) => s.label).join("; ") || "No signals"}>{scam.risk} {scam.score}</span>
                  </td>
                  <td>
                    <span className={`pill ${j.moderation === "ok" ? "active" : j.moderation === "flagged" ? "maybe" : "no"}`}>{j.moderation}</span>
                    {j.moderation_note && <div style={{ fontSize: "0.75rem", color: "var(--ws-muted)" }}>{j.moderation_note}</div>}
                  </td>
                  <td>
                    <form className="form inline" action={setModeration} style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap", alignItems: "center" }}>
                      <input type="hidden" name="id" value={j.id} />
                      <select name="state" defaultValue={j.moderation} aria-label="Moderation state">
                        <option value="ok">ok</option>
                        <option value="flagged">flagged</option>
                        <option value="removed">removed</option>
                      </select>
                      <input name="note" maxLength={1000} placeholder="Note" aria-label="Moderation note" style={{ width: "8rem" }} />
                      <SubmitButton pendingLabel="…">Set</SubmitButton>
                    </form>
                  </td>
                </tr>
              );})}
            </tbody>
          </table>
        ) : (
          <p>No jobs in this view.</p>
        )}
      </section>
    </>
  );
}
