import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { decideLeave } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Leave = {
  id: string;
  profile_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string | null;
  status: string;
};

export default async function CrmLeave({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: leaves }, { data: cands }] = await Promise.all([
    db.from("leave_requests").select("id,profile_id,leave_type,start_date,end_date,days,reason,status").order("status", { ascending: true }).order("start_date", { ascending: false }).limit(500),
    db.rpc("staff_list_candidates"),
  ]);
  const rows = (leaves as Leave[]) ?? [];
  const nameOf = new Map(((cands as Candidate[]) ?? []).map((c) => [c.id, c.full_name || c.email]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Leave requests</h1>
          <p>Approve or reject time-off requests. Pending shown first.</p>
        </div>
      </div>
      {status === "done" && <div className="notice ok" role="status">Decision saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Person</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th><th>Decide</th></tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id}>
                  <td>{nameOf.get(l.profile_id) || l.profile_id.slice(0, 8)}</td>
                  <td>{l.leave_type}</td>
                  <td>{l.start_date}</td>
                  <td>{l.end_date}</td>
                  <td>{l.days}</td>
                  <td><span className={`pill ${l.status}`}>{l.status}</span></td>
                  <td style={{ display: "flex", gap: "0.3rem" }}>
                    {l.status === "pending" ? (
                      <>
                        <form action={decideLeave}>
                          <input type="hidden" name="id" value={l.id} />
                          <input type="hidden" name="decision" value="approved" />
                          <SubmitButton pendingLabel="…">Approve</SubmitButton>
                        </form>
                        <form action={decideLeave}>
                          <input type="hidden" name="id" value={l.id} />
                          <input type="hidden" name="decision" value="rejected" />
                          <SubmitButton pendingLabel="…">Reject</SubmitButton>
                        </form>
                      </>
                    ) : (
                      <span style={{ color: "var(--ws-muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No leave requests.</p>
        )}
      </section>
    </>
  );
}
