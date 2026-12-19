import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { broadcast } from "./actions";

type Row = { id: string; title: string; audience: string; created_at: string };

export default async function Announcements({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("announcements")
    .select("id,title,audience,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Announcements</h1>
          <p>Broadcast a message. It is delivered as a notification to the chosen audience.</p>
        </div>
      </div>
      {status === "sent" && <div className="notice ok" role="status">Announcement sent.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not send. Check the fields.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New announcement</h2>
        <form className="form" action={broadcast}>
          <label>Title<input name="title" required maxLength={200} /></label>
          <label>Message<textarea name="body" rows={4} required maxLength={4000} /></label>
          <div className="form two">
            <label>Audience
              <select name="audience" defaultValue="candidates">
                <option value="candidates">Candidates</option>
                <option value="staff">Staff</option>
                <option value="all">Everyone</option>
              </select>
            </label>
            <label>Link (optional)<input name="link" maxLength={400} placeholder="/portal/offers" /></label>
          </div>
          <div><SubmitButton pendingLabel="Sending…">Send announcement</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Sent</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Title</th><th>Audience</th><th>Date</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.title}</td>
                  <td><span className="pill">{r.audience}</span></td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No announcements yet.</p>
        )}
      </section>
    </>
  );
}
