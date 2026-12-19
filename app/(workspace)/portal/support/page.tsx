import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { openTicket } from "./actions";

type Ticket = { id: string; subject: string; status: string; category: string; updated_at: string };

const CATEGORIES = ["general", "login", "payment", "application", "data", "bug", "other"];

export default async function Support({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("support_tickets")
    .select("id,subject,status,category,updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);
  const tickets = (data as Ticket[]) ?? [];

  return (
    <>
      <h1>Support</h1>
      <p>Raise a question or an issue. Our team replies here and by notification.</p>
      {status === "opened" && <div className="notice ok" role="status">Ticket created. We will reply soon.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not create the ticket. Try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New ticket</h2>
        <form className="form" action={openTicket}>
          <label>Subject<input name="subject" required maxLength={200} /></label>
          <label>
            Category
            <select name="category" defaultValue="general">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>Describe the issue<textarea name="body" rows={4} required maxLength={4000} /></label>
          <div><SubmitButton pendingLabel="Sending…">Create ticket</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Your tickets</h2>
        {tickets.length ? (
          <table>
            <thead><tr><th>Subject</th><th>Category</th><th>Status</th><th>Updated</th></tr></thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/portal/support/${t.id}`}>{t.subject}</Link></td>
                  <td>{t.category}</td>
                  <td><span className={`pill ${t.status}`}>{t.status}</span></td>
                  <td>{new Date(t.updated_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No tickets yet.</p>
        )}
      </section>
    </>
  );
}
