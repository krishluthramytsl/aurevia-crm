import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { mergeCandidates } from "./actions";

type Candidate = { id: string; name: string; email: string | null; contact: string | null; created_at: string };

function normEmail(e: string | null) {
  return (e ?? "").trim().toLowerCase();
}
function normPhone(p: string | null) {
  const d = (p ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

export default async function Duplicates({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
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
          <thead><tr><th>{label}</th><th>Candidates</th><th>Merge</th></tr></thead>
          <tbody>
            {groups.map(([key, v]) => (
              <tr key={key}>
                <td>{key}</td>
                <td>{v.map((c) => `${c.name} (${new Date(c.created_at).toLocaleDateString()})`).join(", ")}</td>
                <td>
                  <form action={mergeCandidates} style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                    <input type="hidden" name="ids" value={v.map((c) => c.id).join(",")} />
                    <select name="into" defaultValue={v[0].id} aria-label="Keep this record">
                      {v.map((c) => <option key={c.id} value={c.id}>Keep: {c.name}</option>)}
                    </select>
                    <Button type="submit" className="ghost">Merge rest in</Button>
                  </form>
                </td>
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
          <p>Records sharing an email or phone. Pick the record to keep and merge the rest in — submissions, placements, documents and talent-pool tags move to the survivor.</p>
        </div>
      </div>
      {status === "merged" && <div className="notice ok" role="status">Candidates merged.</div>}
      {status === "error" && <div className="notice err" role="alert">Merge failed. Try again.</div>}
      <Group label="email" groups={emailDupes} />
      <Group label="phone" groups={phoneDupes} />
    </>
  );
}
