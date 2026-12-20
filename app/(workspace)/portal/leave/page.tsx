import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestLeave } from "./actions";

type Leave = { id: string; leave_type: string; start_date: string; end_date: string; days: number; status: string };

export default async function Leave({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("leave_requests")
    .select("id,leave_type,start_date,end_date,days,status")
    .eq("profile_id", profile.id)
    .order("start_date", { ascending: false })
    .limit(100);
  const rows = (data as Leave[]) ?? [];

  return (
    <>
      <h1>Leave</h1>
      <p>Request time off and track approvals.</p>
      {status === "submitted" && <div className="notice ok" role="status">Leave request submitted.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit. Check the dates.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New request</h2>
        <form className="form" action={requestLeave}>
          <div className="form two">
            <label>Type
              <select name="leave_type" defaultValue="paid">
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="sick">Sick</option>
                <option value="casual">Casual</option>
              </select>
            </label>
            <label>From<input type="date" name="start_date" required /></label>
            <label>To<input type="date" name="end_date" required /></label>
          </div>
          <label>Reason<textarea name="reason" rows={2} maxLength={1000} /></label>
          <div><SubmitButton pendingLabel="Submitting…">Request leave</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Your requests</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id}>
                  <td>{l.leave_type}</td>
                  <td>{l.start_date}</td>
                  <td>{l.end_date}</td>
                  <td>{l.days}</td>
                  <td><span className={`pill ${l.status}`}>{l.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No requests yet.</p>
        )}
      </section>
    </>
  );
}
