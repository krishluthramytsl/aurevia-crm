import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestVerification } from "./actions";

type Verification = {
  id: string;
  kind: string;
  status: string;
  evidence: string | null;
  note: string | null;
  reviewed_at: string | null;
  created_at: string;
};
type Recommendation = {
  id: string;
  author_name: string;
  author_title: string | null;
  body: string;
  created_at: string;
};

const KIND_LABEL: Record<string, string> = {
  email: "Email",
  phone: "Phone",
  identity: "Identity",
  education: "Education",
  employment: "Employment",
};
const STATUS_PILL: Record<string, string> = {
  pending: "new",
  verified: "qualified",
  rejected: "err",
};

export default async function Verify({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const [{ data: verRows, error: verRowsError }, { data: recRows, error: recRowsError }] = await Promise.all([
    db
      .from("verifications")
      .select("id,kind,status,evidence,note,reviewed_at,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("recommendations")
      .select("id,author_name,author_title,body,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (verRowsError || recRowsError) {
    return <div className="notice err" role="alert">Records could not be loaded. Retry or ask an administrator to check database setup and access.</div>;
  }
  const verifications = (verRows as Verification[]) ?? [];
  const recommendations = (recRows as Recommendation[]) ?? [];
  const verifiedCount = verifications.filter((v) => v.status === "verified").length;

  return (
    <>
      <div className="ws-head">
        <h1>Verification</h1>
        <p>Request verification of your email, phone, identity, education, or employment, and see the recommendations added to your profile.</p>
      </div>
      {status === "requested" && <div className="notice ok" role="status">Verification requested. Our team will review it.</div>}
      {status === "error" && <div className="notice err" role="alert">Check your details. You can only have one pending request of each kind.</div>}

      <div className="metric-grid">
        <div className="metric"><strong>{verifications.length}</strong><span>Requests</span></div>
        <div className="metric"><strong>{verifiedCount}</strong><span>Verified</span></div>
        <div className="metric"><strong>{recommendations.length}</strong><span>Recommendations</span></div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Request a verification</h2>
        <form className="form" action={requestVerification}>
          <div className="form two">
            <label>
              Kind
              <select name="kind" required defaultValue="email">
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="identity">Identity</option>
                <option value="education">Education</option>
                <option value="employment">Employment</option>
              </select>
            </label>
          </div>
          <p>Do not include passwords, identity numbers or confidential documents.</p>
          <label>Evidence<textarea name="evidence" rows={3} maxLength={2000} placeholder="Link or note supporting this verification" /></label>
          <div><SubmitButton pendingLabel="Requesting…">Request verification</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>My verifications</h2>
        {verifications.length ? (
          <table>
            <thead><tr><th>Kind</th><th>Status</th><th>Note</th><th>Requested</th></tr></thead>
            <tbody>
              {verifications.map((v) => (
                <tr key={v.id}>
                  <td>{KIND_LABEL[v.kind] || v.kind}</td>
                  <td><span className={`pill ${STATUS_PILL[v.status] || "new"}`}>{v.status}</span></td>
                  <td>{v.note || "—"}</td>
                  <td>{new Date(v.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>You have not requested any verifications yet.</p>
        )}
      </div>

      <div className="panel scroll">
        <h2>My recommendations</h2>
        {recommendations.length ? (
          recommendations.map((rec) => (
            <section key={rec.id} style={{ borderTop: "1px solid var(--border, #e5e7eb)", paddingTop: "0.8rem", marginTop: "0.8rem" }}>
              <div><strong>{rec.author_name}</strong>{rec.author_title ? ` — ${rec.author_title}` : ""}</div>
              <p style={{ margin: "0.4rem 0 0" }}>{rec.body}</p>
              <span style={{ opacity: 0.7, fontSize: "0.85em" }}>{new Date(rec.created_at).toLocaleDateString()}</span>
            </section>
          ))
        ) : (
          <p>No recommendations have been added yet.</p>
        )}
      </div>
    </>
  );
}
