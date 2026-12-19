import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { sendOffer } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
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

  return (
    <>
      <h1>Offers</h1>
      <p>Send offers to candidates and track their response. The candidate accepts or declines in their portal.</p>
      {status === "sent" && <div className="notice ok" role="status">Offer sent.</div>}
      {status === "error" && <div className="notice err" role="alert">The offer was rejected. Check the fields.</div>}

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
