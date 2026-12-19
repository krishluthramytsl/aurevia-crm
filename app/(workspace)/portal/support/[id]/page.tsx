import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { replyTicket } from "../actions";

type Msg = { id: string; body: string; author: string | null; created_at: string };

export default async function Ticket({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { id }, { status }] = await Promise.all([
    requireRole(["user"]),
    params,
    searchParams,
  ]);

  const { data: ticket } = await db
    .from("support_tickets")
    .select("id,subject,status,category")
    .eq("id", id)
    .maybeSingle();
  if (!ticket) notFound();

  const { data: msgs } = await db
    .from("ticket_messages")
    .select("id,body,author,created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });
  const messages = (msgs as Msg[]) ?? [];
  const closed = ticket.status === "closed";

  return (
    <>
      <p><Link href="/portal/support">← All tickets</Link></p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <h1 style={{ margin: 0 }}>{ticket.subject}</h1>
        <span className={`pill ${ticket.status}`}>{ticket.status}</span>
      </div>
      {status === "sent" && <div className="notice ok" role="status">Reply sent.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not send. Try again.</div>}

      <section className="panel">
        {messages.map((m) => {
          const mine = m.author === profile.id;
          return (
            <div key={m.id} style={{ padding: "0.6rem 0", borderBottom: "1px solid var(--ws-border, #eee)" }}>
              <div style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>
                {mine ? "You" : "Support"} · {new Date(m.created_at).toLocaleString()}
              </div>
              <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
            </div>
          );
        })}
        {!messages.length && <p>No messages.</p>}
      </section>

      {!closed && (
        <section className="panel">
          <form className="form" action={replyTicket}>
            <input type="hidden" name="ticket" value={ticket.id} />
            <label>Reply<textarea name="body" rows={3} required maxLength={4000} /></label>
            <div><SubmitButton pendingLabel="Sending…">Send reply</SubmitButton></div>
          </form>
        </section>
      )}
    </>
  );
}
