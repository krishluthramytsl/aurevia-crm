import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createEvent, togglePublish, setRegistrationStatus } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type EventRow = {
  id: string;
  title: string;
  event_type: string;
  starts_at: string;
  venue: string | null;
  link: string | null;
  roles: string | null;
  openings: number | null;
  published: boolean;
};
type Registration = {
  id: string;
  event_id: string;
  candidate_id: string;
  status: string;
};

const TYPE_LABEL: Record<string, string> = {
  walk_in: "Walk-in drive",
  campus: "Campus drive",
  virtual: "Virtual event",
  hiring_day: "Hiring day",
  open_house: "Open house",
};

export default async function Events({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const [{ data: cands, error: candidateError }, { data: eventRows, error: eventError }, { data: regRows, error: regError }] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db
      .from("events")
      .select("id,title,event_type,starts_at,venue,link,roles,openings,published")
      .order("starts_at", { ascending: false })
      .limit(200),
    db
      .from("event_registrations")
      .select("id,event_id,candidate_id,status")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  if (eventError || regError || candidateError) return <div className="notice err" role="alert">Events could not be loaded. Check database setup and permissions.</div>;
  const events = (eventRows as EventRow[]) ?? [];
  const registrations = (regRows as Registration[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));

  const regsByEvent = new Map<string, Registration[]>();
  for (const r of registrations) {
    const list = regsByEvent.get(r.event_id) ?? [];
    list.push(r);
    regsByEvent.set(r.event_id, list);
  }

  const publishedCount = events.filter((e) => e.published).length;

  return (
    <>
      <div className="ws-head">
        <h1>Events</h1>
        <p>Plan hiring events and job fairs. Publish an event to make it visible to candidates, then track who registers and who attends.</p>
      </div>
      {status === "time" && <div className="notice err" role="alert">Choose a future start time in India Standard Time.</div>}
      {status === "created" && <div className="notice ok" role="status">Event created as a draft. Publish it when ready.</div>}
      {status === "published" && <div className="notice ok" role="status">Event published. Candidates can now register.</div>}
      {status === "unpublished" && <div className="notice" role="status">Event unpublished.</div>}
      {status === "updated" && <div className="notice ok" role="status">Registration updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Something was rejected. Check the fields.</div>}

      <div className="metric-grid">
        <div className="metric"><strong>{events.length}</strong><span>Events</span></div>
        <div className="metric"><strong>{publishedCount}</strong><span>Published</span></div>
        <div className="metric"><strong>{registrations.length}</strong><span>Registrations</span></div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Create an event</h2>
        <form className="form" action={createEvent}>
          <div className="form two">
            <label>Title<input name="title" required maxLength={200} placeholder="Pune Walk-in Drive" /></label>
            <label>
              Type
              <select name="event_type" required defaultValue="walk_in">
                <option value="walk_in">Walk-in drive</option>
                <option value="campus">Campus drive</option>
                <option value="virtual">Virtual event</option>
                <option value="hiring_day">Hiring day</option>
                <option value="open_house">Open house</option>
              </select>
            </label>
            <label>Starts at (IST)<input name="starts_at" type="datetime-local" required /></label>
            <label>Openings<input name="openings" type="number" min={0} placeholder="25" /></label>
            <label>Venue<input name="venue" maxLength={200} placeholder="Baner office / Online" /></label>
            <label>Link<input type="url" name="link" maxLength={500} placeholder="https://meet…" /></label>
          </div>
          <label>Roles<textarea name="roles" rows={2} maxLength={2000} placeholder="Java Developer, QA, Support…" /></label>
          <div><SubmitButton pendingLabel="Creating…">Create event</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Events</h2>
        {events.length ? (
          events.map((e) => {
            const regs = regsByEvent.get(e.id) ?? [];
            return (
              <section key={e.id} style={{ borderTop: "1px solid var(--border, #e5e7eb)", paddingTop: "0.8rem", marginTop: "0.8rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                  <h3 style={{ margin: 0 }}>{e.title}</h3>
                  <span className={`pill ${e.published ? "published" : "draft"}`}>{e.published ? "Published" : "Draft"}</span>
                </div>
                <div style={{ marginTop: "0.4rem", display: "grid", gap: "0.2rem" }}>
                  <span><strong>Type:</strong> {TYPE_LABEL[e.event_type] || e.event_type}</span>
                  <span><strong>When:</strong> {new Date(e.starts_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST</span>
                  {e.venue && <span><strong>Venue:</strong> {e.venue}</span>}
                  {e.link && /^https?:\/\//i.test(e.link) && <a className="text-link" href={e.link} target="_blank" rel="noopener noreferrer">Open event link</a>}
                  {e.roles && <span><strong>Roles:</strong> {e.roles}</span>}
                  {e.openings != null && <span><strong>Openings:</strong> {e.openings}</span>}
                  <span><strong>Registrations:</strong> {regs.length}</span>
                </div>
                <div style={{ marginTop: "0.6rem" }}>
                  {(e.published || Date.parse(e.starts_at) > Date.now()) ? <form action={togglePublish} style={{ display: "inline" }}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="published" value={e.published ? "false" : "true"} />
                    <SubmitButton className="ghost" pendingLabel="…">{e.published ? "Unpublish" : "Publish"}</SubmitButton>
                  </form> : <span>Registration closed</span>}
                </div>
                {regs.length > 0 && (
                  <table style={{ marginTop: "0.6rem" }}>
                    <thead><tr><th>Candidate</th><th>Status</th><th>Mark</th></tr></thead>
                    <tbody>
                      {regs.map((r) => (
                        <tr key={r.id}>
                          <td>{nameOf.get(r.candidate_id) || "—"}</td>
                          <td><span className={`pill ${r.status}`}>{r.status.replace("_", " ")}</span></td>
                          <td style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                            {["arrived", "no_show", "registered"].filter((s) => s !== r.status).map((s) => (
                              <form action={setRegistrationStatus} key={s} style={{ display: "inline" }}>
                                <input type="hidden" name="id" value={r.id} />
                                <input type="hidden" name="status" value={s} />
                                <SubmitButton className="ghost" pendingLabel="…">{s === "no_show" ? "no show" : s}</SubmitButton>
                              </form>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            );
          })
        ) : (
          <p>No events yet. Create one above.</p>
        )}
      </div>
    </>
  );
}
