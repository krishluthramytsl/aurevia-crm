import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { sendMessage } from "../actions";

export default async function PortalMessages({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);

  const { data } = await db
    .from("messages")
    .select("id,sender_id,body,created_at")
    .eq("candidate_id", profile.id)
    .order("created_at", { ascending: true })
    .limit(200);
  const rows = data ?? [];

  // Mark incoming (staff) messages as read now that the candidate is viewing.
  await db
    .from("messages")
    .update({ read: true })
    .eq("candidate_id", profile.id)
    .eq("read", false)
    .neq("sender_id", profile.id);

  return (
    <>
      <h1>Messages</h1>
      <p>Chat with your advisor. They typically reply within one business day.</p>

      {status === "sent" && <div className="notice ok" role="status">Message sent.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not send your message.</div>}

      <div className="panel">
        <div className="ws-thread">
          {rows.length ? (
            rows.map((m) => {
              const mine = m.sender_id === profile.id;
              return (
                <div key={m.id} className={`ws-bubble${mine ? " mine" : ""}`}>
                  <span className="ws-bubble-body">{m.body}</span>
                  <span className="ws-bubble-time">{new Date(m.created_at as string).toLocaleString()}</span>
                </div>
              );
            })
          ) : (
            <p>No messages yet. Send the first one below.</p>
          )}
        </div>
        <form className="form" action={sendMessage} style={{ marginTop: "1rem" }}>
          <label>
            Message
            <textarea name="body" rows={3} required maxLength={4000} placeholder="Type your message…" />
          </label>
          <div><Button type="submit">Send</Button></div>
        </form>
      </div>
    </>
  );
}
