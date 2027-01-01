import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { staffReply, setStatus, linkTicket } from "../actions";

const LINK_KINDS = ["candidate", "job", "placement", "client"] as const;
function linkHref(kind: string | null, relatedId: string | null): string {
  if (!kind || !relatedId) return "#";
  if (kind === "job") return `/crm/jobs/${relatedId}`;
  if (kind === "client") return `/crm/clients/${relatedId}`;
  if (kind === "placement") return "/crm/placements";
  return "/crm/candidates";
}

type Msg = { id: string; body: string; author: string | null; internal: boolean; created_at: string };

const NEXT: Record<string, string[]> = {
  open: ["pending", "resolved", "closed"],
  pending: ["resolved", "closed"],
  resolved: ["closed", "open"],
  closed: ["open"],
};

export default async function StaffTicket({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { id }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const { data: ticket } = await db
    .from("support_tickets")
    .select("id,subject,status,category,priority,related_kind,related_id")
    .eq("id", id)
    .maybeSingle();
  if (!ticket) notFound();

  const { data: msgs } = await db
    .from("ticket_messages")
    .select("id,body,author,internal,created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });
  const messages = (msgs as Msg[]) ?? [];

  return (
    <>
      <p><Link href="/crm/support">← Queue</Link></p>
      <div className="ws-head">
        <div>
          <h1>{ticket.subject}</h1>
          <p>{ticket.category} · priority {ticket.priority}</p>
        </div>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {(NEXT[ticket.status] ?? []).map((s) => (
            <form key={s} action={setStatus}>
              <input type="hidden" name="id" value={ticket.id} />
              <input type="hidden" name="status" value={s} />
              <SubmitButton className="ghost" pendingLabel="…">Mark {s}</SubmitButton>
            </form>
          ))}
        </div>
      </div>
      {status === "sent" && <div className="notice ok" role="status">Reply added.</div>}
      {status === "moved" && <div className="notice ok" role="status">Status updated.</div>}
      {status === "linked" && <div className="notice ok" role="status">Linked record updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Linked record</h2>
        {ticket.related_kind && ticket.related_id ? (
          <p>This ticket is linked to a <strong>{ticket.related_kind}</strong> — <Link href={linkHref(ticket.related_kind, ticket.related_id)}>open record</Link>.</p>
        ) : (
          <p style={{ color: "var(--ws-muted)" }}>Not linked to a record yet.</p>
        )}
        <form action={linkTicket} style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <input type="hidden" name="id" value={ticket.id} />
          <label>Kind<select name="kind" defaultValue={ticket.related_kind ?? ""}>
            <option value="">— none —</option>
            {LINK_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select></label>
          <label>Record ID<input name="related_id" defaultValue={ticket.related_id ?? ""} maxLength={36} placeholder="uuid" style={{ width: "20rem" }} /></label>
          <SubmitButton className="ghost" pendingLabel="Saving…">Save link</SubmitButton>
        </form>
      </section>

      <section className="panel">
        {messages.map((m) => (
          <div key={m.id} style={{ padding: "0.6rem 0", borderBottom: "1px solid var(--ws-border, #eee)", background: m.internal ? "rgba(255,196,0,.08)" : undefined }}>
            <div style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>
              {m.internal ? "Internal note" : "Message"} · {new Date(m.created_at).toLocaleString()}
            </div>
            <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
          </div>
        ))}
        {!messages.length && <p>No messages.</p>}
      </section>

      <section className="panel">
        <form className="form" action={staffReply}>
          <input type="hidden" name="ticket" value={ticket.id} />
          <label>Reply<textarea name="body" rows={3} required maxLength={4000} /></label>
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontSize: "0.85rem" }}>
            <input type="checkbox" name="internal" value="on" /> Internal note (hidden from requester)
          </label>
          <div><SubmitButton pendingLabel="Sending…">Send</SubmitButton></div>
        </form>
      </section>
    </>
  );
}
