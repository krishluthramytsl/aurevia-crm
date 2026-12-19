import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { setVerification, addRecommendation } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Verification = {
  id: string;
  candidate_id: string;
  kind: string;
  status: string;
  evidence: string | null;
  note: string | null;
  reviewed_at: string | null;
  created_at: string;
};

const KIND_LABEL: Record<string, string> = {
  email: "Email",
  phone: "Phone",
  identity: "Identity",
  education: "Education",
  employment: "Employment",
};

export default async function Verifications({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const [{ data: cands, error: candsError }, { data: verRows, error: verRowsError }] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db
      .from("verifications")
      .select("id,candidate_id,kind,status,evidence,note,reviewed_at,created_at")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  if (candsError || verRowsError) {
    return <div className="notice err" role="alert">Records could not be loaded. Retry or ask an administrator to check database setup and access.</div>;
  }
  const candidates = (cands as Candidate[]) ?? [];
  const verifications = (verRows as Verification[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));
  const pending = verifications.filter((v) => v.status === "pending");

  return (
    <>
      <div className="ws-head">
        <h1>Verifications</h1>
        <p>Review verification requests from candidates and add recommendations that vouch for them.</p>
      </div>
      {status === "verified" && <div className="notice ok" role="status">Verification approved. The candidate was notified.</div>}
      {status === "rejected" && <div className="notice" role="status">Verification rejected. The candidate was notified.</div>}
      {status === "recommended" && <div className="notice ok" role="status">Recommendation added.</div>}
      {status === "error" && <div className="notice err" role="alert">Check the fields and refresh the queue. Another reviewer may have already handled this request.</div>}

      <div className="metric-grid">
        <div className="metric"><strong>{pending.length}</strong><span>Pending</span></div>
        <div className="metric"><strong>{verifications.filter((v) => v.status === "verified").length}</strong><span>Verified</span></div>
        <div className="metric"><strong>{verifications.length}</strong><span>Total requests</span></div>
      </div>

      <div className="panel scroll">
        <h2 style={{ marginTop: 0 }}>Pending queue</h2>
        {pending.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Kind</th><th>Evidence</th><th>Requested</th><th>Review</th></tr></thead>
            <tbody>
              {pending.map((v) => (
                <tr key={v.id}>
                  <td>{nameOf.get(v.candidate_id) || "—"}</td>
                  <td>{KIND_LABEL[v.kind] || v.kind}</td>
                  <td>{v.evidence || "—"}</td>
                  <td>{new Date(v.created_at).toLocaleDateString()}</td>
                  <td style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    <form action={setVerification} style={{ display: "inline" }}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="status" value="verified" />
                      <SubmitButton className="ghost" pendingLabel="…">Verify</SubmitButton>
                    </form>
                    <form action={setVerification} style={{ display: "inline" }}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="status" value="rejected" />
                      <label>Reason for candidate<input name="note" maxLength={2000} required /></label>
                      <SubmitButton className="ghost" pendingLabel="…">Reject</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No pending verification requests.</p>
        )}
      </div>

      <div className="panel scroll">
        <h2>All verifications</h2>
        {verifications.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Kind</th><th>Status</th><th>Note</th><th>Requested</th></tr></thead>
            <tbody>
              {verifications.map((v) => (
                <tr key={v.id}>
                  <td>{nameOf.get(v.candidate_id) || "—"}</td>
                  <td>{KIND_LABEL[v.kind] || v.kind}</td>
                  <td><span className={`pill ${v.status}`}>{v.status}</span></td>
                  <td>{v.note || "—"}</td>
                  <td>{new Date(v.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No verification requests yet.</p>
        )}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Add a recommendation</h2>
        <form className="form" action={addRecommendation}>
          <div className="form two">
            <label>
              Candidate
              <select name="candidate_id" required defaultValue="">
                <option value="" disabled>Select a candidate…</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                ))}
              </select>
            </label>
            <label>Author name<input name="author_name" required maxLength={200} placeholder="Jane Smith" /></label>
            <label>Author title<input name="author_title" maxLength={200} placeholder="Engineering Manager, Acme" /></label>
          </div>
          <label>Recommendation<textarea name="body" required rows={4} maxLength={4000} placeholder="What makes this candidate stand out…" /></label>
          <div><SubmitButton pendingLabel="Saving…">Add recommendation</SubmitButton></div>
        </form>
      </div>
    </>
  );
}
