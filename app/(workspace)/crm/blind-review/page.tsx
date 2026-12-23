import { requireRole } from "@/lib/access";

type Candidate = {
  id: string;
  domain: string | null;
  visa_status: string | null;
  timezone: string | null;
  status: string | null;
};

// Blind-CV mode: review candidates on skills/domain only. Name, contact, email,
// gender and DOB are never selected, so bias on identity is designed out.
export default async function BlindReview() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db
    .from("candidates")
    .select("id,domain,visa_status,timezone,status")
    .order("created_at", { ascending: false })
    .limit(2000);
  const rows = (data as Candidate[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Blind review</h1>
          <p>Candidates anonymised to domain, work authorisation and timezone. Identity is hidden to reduce bias.</p>
        </div>
      </div>

      <div className="notice" role="note">
        Names, phone, email, gender and date of birth are excluded by design. Reveal identity only after a shortlist decision.
      </div>

      <section className="panel scroll">
        <h2>{rows.length} candidates</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Ref</th><th>Domain</th><th>Work auth</th><th>Timezone</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><code>C-{c.id.slice(0, 8)}</code></td>
                  <td>{c.domain || "—"}</td>
                  <td>{c.visa_status || "—"}</td>
                  <td>{c.timezone || "—"}</td>
                  <td><span className={`pill ${c.status ?? ""}`}>{c.status || "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No candidates.</p>
        )}
      </section>
    </>
  );
}
