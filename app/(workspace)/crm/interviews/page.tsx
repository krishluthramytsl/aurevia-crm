import { Fragment } from "react";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { scheduleInterview, setInterviewStatus, setInterviewKit, recordDebrief, proposeSlots, addPanelist, removePanelist } from "./actions";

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
  kit: string | null;
  debrief: string | null;
  outcome: string | null;
};
type Slot = { id: string; interview_id: string; slot_at: string; chosen: boolean };
type Panelist = { interview_id: string; member: string; panel_role: string };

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
    db.from("interviews").select("id,candidate_id,title,mode,scheduled_at,location,status,kit,debrief,outcome").order("scheduled_at", { ascending: false }).limit(100),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  const interviews = (rows as Interview[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));
  const ivIds = interviews.map((i) => i.id);
  const slotsBy = new Map<string, Slot[]>();
  const panelBy = new Map<string, Panelist[]>();
  const { data: staffData } = await db.from("profiles").select("id,full_name").in("role", ["admin", "super_admin"]).limit(200);
  const staff = (staffData as { id: string; full_name: string | null }[]) ?? [];
  const staffName = new Map(staff.map((s) => [s.id, s.full_name || s.id.slice(0, 8)]));
  if (ivIds.length) {
    const [{ data: slotData }, { data: panelData }] = await Promise.all([
      db.from("interview_slots").select("id,interview_id,slot_at,chosen").in("interview_id", ivIds).order("slot_at"),
      db.from("interview_panel").select("interview_id,member,panel_role").in("interview_id", ivIds),
    ]);
    for (const s of ((slotData as Slot[]) ?? [])) (slotsBy.get(s.interview_id) ?? slotsBy.set(s.interview_id, []).get(s.interview_id)!).push(s);
    for (const p of ((panelData as Panelist[]) ?? [])) (panelBy.get(p.interview_id) ?? panelBy.set(p.interview_id, []).get(p.interview_id)!).push(p);
  }

  return (
    <>
      <h1>Interviews</h1>
      <p>Schedule candidate interviews and track outcomes. The candidate is notified in their portal.</p>
      {status === "scheduled" && <div className="notice ok" role="status">Interview scheduled.</div>}
      {status === "updated" && <div className="notice ok" role="status">Interview updated.</div>}
      {status === "slots" && <div className="notice ok" role="status">Slots offered. The candidate can pick one in their portal.</div>}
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
                <Fragment key={i.id}>
                <tr>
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
                <tr>
                  <td colSpan={6} style={{ background: "var(--ws-surface,#fafafa)" }}>
                    <details>
                      <summary>Kit · debrief · slots{i.outcome ? ` — outcome: ${i.outcome}` : ""}</summary>
                      <div style={{ display: "grid", gap: "0.8rem", marginTop: "0.6rem" }}>
                        <form className="form" action={setInterviewKit}>
                          <input type="hidden" name="id" value={i.id} />
                          <label>Interview kit (focus areas / questions)
                            <textarea name="kit" rows={3} maxLength={4000} defaultValue={i.kit ?? ""} placeholder="What to cover, questions to ask…" />
                          </label>
                          <div><SubmitButton className="ghost" pendingLabel="…">Save kit</SubmitButton></div>
                        </form>

                        <form className="form" action={recordDebrief}>
                          <input type="hidden" name="id" value={i.id} />
                          <label>Debrief<textarea name="debrief" rows={2} maxLength={4000} defaultValue={i.debrief ?? ""} placeholder="How it went…" /></label>
                          <label>Recommendation
                            <select name="outcome" defaultValue={i.outcome ?? ""}>
                              <option value="">—</option>
                              <option value="proceed">Proceed</option>
                              <option value="hold">Hold</option>
                              <option value="reject">Reject</option>
                            </select>
                          </label>
                          <div><SubmitButton className="ghost" pendingLabel="…">Save debrief</SubmitButton></div>
                        </form>

                        <form className="form" action={proposeSlots}>
                          <input type="hidden" name="id" value={i.id} />
                          <label>Offer time slots (candidate picks one)</label>
                          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                            <input type="datetime-local" name="slot" aria-label="Slot 1" />
                            <input type="datetime-local" name="slot" aria-label="Slot 2" />
                            <input type="datetime-local" name="slot" aria-label="Slot 3" />
                          </div>
                          <div><SubmitButton className="ghost" pendingLabel="…">Offer slots</SubmitButton></div>
                          {(slotsBy.get(i.id) ?? []).length > 0 && (
                            <ul style={{ fontSize: "0.82rem", margin: "0.3rem 0" }}>
                              {(slotsBy.get(i.id) ?? []).map((s) => (
                                <li key={s.id}>{new Date(s.slot_at).toLocaleString()}{s.chosen ? " ✓ chosen" : ""}</li>
                              ))}
                            </ul>
                          )}
                        </form>

                        <div className="form">
                          <label>Interview panel</label>
                          {(panelBy.get(i.id) ?? []).length > 0 && (
                            <ul style={{ fontSize: "0.82rem", margin: "0.2rem 0" }}>
                              {(panelBy.get(i.id) ?? []).map((p) => (
                                <li key={p.member}>{staffName.get(p.member) || p.member.slice(0, 8)} · {p.panel_role}
                                  {" "}<form style={{ display: "inline" }} action={removePanelist}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="member" value={p.member} /><button className="text-link" type="submit">×</button></form>
                                </li>
                              ))}
                            </ul>
                          )}
                          <form className="form inline" action={addPanelist} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end", flexWrap: "wrap" }}>
                            <input type="hidden" name="id" value={i.id} />
                            <label>Member<select name="member" required defaultValue=""><option value="" disabled>Choose staff</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.id.slice(0, 8)}</option>)}</select></label>
                            <label>Role<select name="panel_role" defaultValue="panelist"><option value="lead">Lead</option><option value="panelist">Panelist</option><option value="observer">Observer</option></select></label>
                            <SubmitButton className="ghost" pendingLabel="…">Add</SubmitButton>
                          </form>
                        </div>
                      </div>
                    </details>
                  </td>
                </tr>
                </Fragment>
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
