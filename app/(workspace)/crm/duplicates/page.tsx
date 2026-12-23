import { requireRole } from "@/lib/access";

type Candidate = { id: string; name: string; email: string | null; contact: string | null; created_at: string };

function normEmail(e: string | null) {
  return (e ?? "").trim().toLowerCase();
}
function normPhone(p: string | null) {
  const d = (p ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

export default async function Duplicates() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("candidates").select("id,name,email,contact,created_at").limit(100000);
  const cands = (data as Candidate[]) ?? [];

  const byEmail = new Map<string, Candidate[]>();
  const byPhone = new Map<string, Candidate[]>();
  for (const c of cands) {
    const e = normEmail(c.email);
    const p = normPhone(c.contact);
    if (e) (byEmail.get(e) ?? byEmail.set(e, []).get(e)!).push(c);
    if (p) (byPhone.get(p) ?? byPhone.set(p, []).get(p)!).push(c);
  }
  const emailDupes = [...byEmail.entries()].filter(([, v]) => v.length > 1);
  const phoneDupes = [...byPhone.entries()].filter(([, v]) => v.length > 1);

  const Group = ({ label, groups }: { label: string; groups: [string, Candidate[]][] }) => (
    <section className="panel scroll">
      <h2>Same {label} ({groups.length} group{groups.length === 1 ? "" : "s"})</h2>
      {groups.length ? (
        <table>
          <thead><tr><th>{label}</th><th>Candidates</th><th>Created</th></tr></thead>
          <tbody>
            {groups.map(([key, v]) => (
              <tr key={key}>
                <td>{key}</td>
                <td>{v.map((c) => c.name).join(", ")}</td>
                <td>{v.map((c) => new Date(c.created_at).toLocaleDateString()).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No {label} duplicates.</p>
      )}
    </section>
  );

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Duplicate candidates</h1>
          <p>Records sharing an email or phone. Review and merge manually.</p>
        </div>
      </div>
      <Group label="email" groups={emailDupes} />
      <Group label="phone" groups={phoneDupes} />
    </>
  );
}
