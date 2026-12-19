import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { addBlock, removeBlock } from "./actions";

type Block = { id: string; kind: string; value: string; reason: string | null; created_at: string };

export default async function Blocklist({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("blocklist")
    .select("id,kind,value,reason,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = (data as Block[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Blocklist</h1>
          <p>Block abusive emails, phone numbers, domains and IPs. Used to screen sign-ups and applications.</p>
        </div>
      </div>
      {status === "added" && <div className="notice ok" role="status">Added to blocklist.</div>}
      {status === "removed" && <div className="notice ok" role="status">Removed.</div>}
      {status === "dupe" && <div className="notice err" role="alert">That value is already blocked.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Add a block</h2>
        <form className="form" action={addBlock} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <label>Type
            <select name="kind" defaultValue="email">
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="domain">Domain</option>
              <option value="ip">IP</option>
            </select>
          </label>
          <label style={{ flex: 1, minWidth: 200 }}>Value<input name="value" required maxLength={200} placeholder="spammer@example.com" /></label>
          <label style={{ flex: 1, minWidth: 160 }}>Reason<input name="reason" maxLength={400} /></label>
          <SubmitButton pendingLabel="Adding…">Block</SubmitButton>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Blocked ({rows.length})</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Type</th><th>Value</th><th>Reason</th><th></th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td><span className="pill">{b.kind}</span></td>
                  <td>{b.value}</td>
                  <td>{b.reason || "—"}</td>
                  <td>
                    <form action={removeBlock}>
                      <input type="hidden" name="id" value={b.id} />
                      <SubmitButton className="ghost" pendingLabel="…">Remove</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Nothing blocked.</p>
        )}
      </section>
    </>
  );
}
