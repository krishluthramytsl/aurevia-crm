import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { sendOffer, respondCounter } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Counter = { id: string; offer_id: string; party: string; compensation: string | null; note: string | null; created_at: string };
type Offer = {
  id: string;
  candidate_id: string;
  title: string;
  compensation: string | null;
  status: string;
  start_date: string | null;
  expires_at: string | null;
  created_at: string;
};

export default async function Offers({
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
    db.from("offers").select("id,candidate_id,title,compensation,status,start_date,expires_at,created_at").order("created_at", { ascending: false }).limit(200),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  const offers = (rows as Offer[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));

  const counteredIds = offers.filter((o) => o.status === "countered").map((o) => o.id);
  const countersBy = new Map<string, Counter[]>();
  if (counteredIds.length) {
    const { data: cData } = await db.from("offer_counters").select("id,offer_id,party,compensation,note,created_at").in("offer_id", counteredIds).order("created_at");
    for (const c of ((cData as Counter[]) ?? [])) (countersBy.get(c.offer_id) ?? countersBy.set(c.offer_id, []).get(c.offer_id)!).push(c);
  }
  const countered = offers.filter((o) => o.status === "countered");

  return (
    <>
      <h1>Offers</h1>
      <p>Send offers to candidates and track their response. The candidate accepts or declines in their portal.</p>
      {status === "sent" && <div className="notice ok" role="status">Offer sent.</div>}
      {status === "counter-handled" && <div className="notice ok" role="status">Counter handled.</div>}
      {status === "error" && <div className="notice err" role="alert">The offer was rejected. Check the fields.</div>}

      {countered.length > 0 && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>Counters awaiting response</h2>
          {countered.map((o) => (
            <div key={o.id} style={{ borderTop: "1px solid var(--ws-border,#eee)", paddingTop: "0.7rem", marginTop: "0.7rem" }}>
              <strong>{nameOf.get(o.candidate_id) || "—"} — {o.title}</strong> (current: {o.compensation || "—"})
              <ul style={{ fontSize: "0.83rem", margin: "0.3rem 0" }}>
                {(countersBy.get(o.id) ?? []).map((c) => (
                  <li key={c.id}><strong>{c.party === "candidate" ? "Candidate" : "You"}:</strong> {c.compensation ? `proposed ${c.compensation}. ` : ""}{c.note ?? ""}</li>
                ))}
              </ul>
              <form action={respondCounter} style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "flex-end" }}>
                <input type="hidden" name="id" value={o.id} />
                <label style={{ fontSize: "0.8rem" }}>Revised comp<input name="compensation" maxLength={120} placeholder="keep / new" /></label>
                <input name="note" maxLength={2000} placeholder="Note to candidate" aria-label="Note" style={{ flex: 1, minWidth: "8rem" }} />
                <button type="submit" name="action" value="revise" className="btn">Revise &amp; re-send</button>
                <button type="submit" name="action" value="decline" className="btn ghost">Decline counter</button>
              </form>
            </div>
          ))}
        </div>
      )}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Send an offer</h2>
        <form className="form" action={sendOffer}>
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
            <label>Role / title<input name="title" required maxLength={200} placeholder="Senior Java Developer" /></label>
            <label>Compensation<input name="compensation" maxLength={120} placeholder="18 LPA" /></label>
            <label>Location<input name="location" maxLength={160} placeholder="Pune / Remote" /></label>
            <label>Start date<input name="start_date" type="date" /></label>
            <label>Offer expires<input name="expires_at" type="date" /></label>
          </div>
          <label>Details<textarea name="details" rows={3} maxLength={4000} placeholder="CTC breakup, benefits, conditions…" /></label>
          <div><SubmitButton pendingLabel="Sending…">Send offer</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Sent offers</h2>
        {offers.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Role</th><th>Compensation</th><th>Start</th><th>Status</th></tr></thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td>{nameOf.get(o.candidate_id) || "—"}</td>
                  <td>{o.title}</td>
                  <td>{o.compensation || "—"}</td>
                  <td>{o.start_date ? new Date(o.start_date).toLocaleDateString() : "—"}</td>
                  <td><span className={`pill ${o.status}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No offers sent yet.</p>
        )}
      </div>
    </>
  );
}
