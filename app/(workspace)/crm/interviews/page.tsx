import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { scheduleInterview, setInterviewStatus } from "./actions";

const MODES = ["phone", "video", "onsite", "panel"] as const;
const STATUSES = ["scheduled", "completed", "cancelled", "no_show"] as const;

type Candidate = { id: string; full_name: string | null; email: string };
type Interview = {
  id: string;
  candidate_id: string;
  title: string;
  mode: string;
  scheduled_at: string;
  location: string | null;
  status: string;
};

export default async function Interviews({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const [{ data: cands }, { data: rows }] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db.from("interviews").select("id,candidate_id,title,mode,scheduled_at,location,status").order("scheduled_at", { ascending: false }).limit(100),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  const interviews = (rows as Interview[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));

  return (
    <>
      <h1>Interviews</h1>
      <p>Schedule candidate interviews and track outcomes. The candidate is notified in their portal.</p>
      {status === "scheduled" && <div className="notice ok" role="status">Interview scheduled.</div>}
      {status === "updated" && <div className="notice ok" role="status">Interview updated.</div>}
      {status === "error" && <div className="notice err" role="alert">The action was rejected. Check the fields.</div>}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Schedule an interview</h2>
        <form className="form" action={scheduleInterview}>
          <div className="form two">
            <label>
              Candidate
              <select name="candidate" required defaultValue="">
                <option value="" disabled>Select a candidate…</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                ))}
              </select>
            </label>
            <label>Title<input name="title" required maxLength={200} placeholder="Technical round 1" /></label>
            <label>
              Mode
              <select name="mode" defaultValue="video">
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label>Date &amp; time<input name="scheduled_at" type="datetime-local" required /></label>
          </div>
          <label>Location / link<input name="location" maxLength={400} placeholder="Zoom link or office address" /></label>
          <div><SubmitButton pendingLabel="Scheduling…">Schedule</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Scheduled</h2>
        {interviews.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Title</th><th>Mode</th><th>When</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {interviews.map((i) => (
                <tr key={i.id}>
                  <td>{nameOf.get(i.candidate_id) || "—"}</td>
                  <td>{i.title}{i.location ? <div style={{ fontSize: "0.8rem", color: "#8a8373" }}>{i.location}</div> : null}</td>
                  <td>{i.mode}</td>
                  <td>{new Date(i.scheduled_at).toLocaleString()}</td>
                  <td><span className={`pill ${i.status}`}>{i.status.replace("_", " ")}</span></td>
                  <td>
                    <form className="form inline" action={setInterviewStatus}>
                      <input type="hidden" name="id" value={i.id} />
                      <select name="status" defaultValue={i.status} aria-label="Status">
                        {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </select>
                      <SubmitButton pendingLabel="…">Save</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No interviews scheduled yet.</p>
        )}
      </div>
    </>
  );
}
