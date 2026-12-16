import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { sendStaffMessage } from "../actions";

type Cand = { id: string; full_name: string | null; email: string };

export default async function Thread({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { id }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const [{ data: msgData }, { data: candData }] = await Promise.all([
    db.from("messages").select("id,sender_id,body,created_at").eq("candidate_id", id).order("created_at", { ascending: true }).limit(200),
    db.rpc("staff_list_candidates"),
  ]);
  const rows = msgData ?? [];
  const candidates = (candData as Cand[] | null) ?? [];
  const cand = candidates.find((c) => c.id === id);
  const name = cand ? cand.full_name || cand.email : "Candidate";

  // Mark candidate -> staff messages read.
  await db.from("messages").update({ read: true }).eq("candidate_id", id).eq("read", false).eq("sender_id", id);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{name}</h1>
          <p><Link href="/crm/messages">← All conversations</Link></p>
        </div>
      </div>

      {status === "sent" && <div className="notice ok" role="status">Reply sent.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not send the message.</div>}

      <div className="panel">
        <div className="ws-thread">
          {rows.length ? (
            rows.map((m) => {
              const mine = m.sender_id === profile.id || m.sender_id !== id;
              return (
                <div key={m.id} className={`ws-bubble${mine ? " mine" : ""}`}>
                  <span className="ws-bubble-body">{m.body}</span>
                  <span className="ws-bubble-time">{new Date(m.created_at as string).toLocaleString()}</span>
                </div>
              );
            })
          ) : (
            <p>No messages yet. Send the first message below.</p>
          )}
        </div>
        <form className="form" action={sendStaffMessage} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="candidate_id" value={id} />
          <label>
            Reply
            <textarea name="body" rows={3} required maxLength={4000} placeholder="Type your reply…" />
          </label>
          <div><Button type="submit">Send</Button></div>
        </form>
      </div>
    </>
  );
}
