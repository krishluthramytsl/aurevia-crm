import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { purgeDue, setDeletionStatus } from "./actions";

type Req = { id: string; profile_id: string; reason: string | null; status: string; created_at: string; purge_after: string | null };

export default async function Erasure({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: reqs }, { data: profs }] = await Promise.all([
    db.from("deletion_requests").select("id,profile_id,reason,status,created_at,purge_after").order("created_at", { ascending: true }).limit(2000),
    db.from("profiles").select("id,full_name").limit(5000),
  ]);
  const requests = (reqs as Req[]) ?? [];
  const nameOf = new Map(((profs as { id: string; full_name: string | null }[]) ?? []).map((p) => [p.id, p.full_name]));
  const now = new Date().toISOString();
  const dueCount = requests.filter((r) => r.status === "pending" && r.purge_after && r.purge_after <= now).length;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Erasure queue</h1>
          <p>DPDP data-erasure requests. The 30-day grace period must pass before a record is purged.</p>
        </div>
        <form action={purgeDue}>
          <Button type="submit" className={dueCount ? "" : "ghost"}>Purge due now ({dueCount})</Button>
        </form>
      </div>
      {status === "purged" && <div className="notice ok" role="status">Due requests purged.</div>}
      {status === "moved" && <div className="notice ok" role="status">Status updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <div className="panel scroll">
        {requests.length ? (
          <table>
            <thead><tr><th>Requester</th><th>Reason</th><th>Status</th><th>Requested</th><th>Purge after</th><th>Action</th></tr></thead>
            <tbody>
              {requests.map((r) => {
                const due = r.status === "pending" && r.purge_after && r.purge_after <= now;
                return (
                  <tr key={r.id}>
                    <td>{nameOf.get(r.profile_id) || r.profile_id.slice(0, 8)}</td>
                    <td>{r.reason || "—"}</td>
                    <td><span className={`pill ${r.status === "pending" ? "" : "active"}`}>{r.status}</span></td>
                    <td>{new Date(r.created_at).toLocaleDateString()}</td>
                    <td>{r.purge_after ? <span style={due ? { color: "var(--danger,#c0392b)", fontWeight: 600 } : undefined}>{new Date(r.purge_after).toLocaleDateString()}{due ? " (due)" : ""}</span> : "—"}</td>
                    <td>
                      {r.status === "pending" ? (
                        <div style={{ display: "flex", gap: "0.3rem" }}>
                          {(["actioned", "rejected"] as const).map((s) => (
                            <form key={s} action={setDeletionStatus}>
                              <input type="hidden" name="id" value={r.id} />
                              <input type="hidden" name="status" value={s} />
                              <Button type="submit" className="ghost">{s === "actioned" ? "Mark actioned" : "Reject"}</Button>
                            </form>
                          ))}
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>No erasure requests.</p>
        )}
      </div>
    </>
  );
}
