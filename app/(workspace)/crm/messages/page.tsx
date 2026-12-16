import Link from "next/link";
import { requireRole } from "@/lib/access";

type Msg = { id: string; candidate_id: string; sender_id: string; body: string; read: boolean; created_at: string };
type Cand = { id: string; full_name: string | null; email: string };

export default async function Messages() {
  const { db } = await requireRole(["super_admin", "admin"]);

  const [{ data: msgData }, { data: candData }] = await Promise.all([
    db.from("messages").select("id,candidate_id,sender_id,body,read,created_at").order("created_at", { ascending: false }).limit(500),
    db.rpc("staff_list_candidates"),
  ]);
  const msgs = (msgData as Msg[] | null) ?? [];
  const candidates = (candData as Cand[] | null) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));

  // Build one row per candidate conversation: latest message + unread-from-candidate count.
  const convo = new Map<string, { last: Msg; unread: number }>();
  for (const m of msgs) {
    const cur = convo.get(m.candidate_id);
    if (!cur) convo.set(m.candidate_id, { last: m, unread: 0 });
    const entry = convo.get(m.candidate_id)!;
    if (m.sender_id === m.candidate_id && !m.read) entry.unread += 1;
  }
  const rows = [...convo.entries()].map(([id, v]) => ({ id, name: nameOf.get(id) || "Candidate", ...v }));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Messages</h1>
          <p>Conversations with candidates. Select one to reply, or start a new chat below.</p>
        </div>
      </div>

      <div className="ws-chat">
        <div className="ws-chat-list panel">
          <h2 style={{ marginTop: 0 }}>Conversations</h2>
          {rows.length ? (
            <ul className="ws-conv">
              {rows.map((c) => (
                <li key={c.id} className="ws-conv-item">
                  <Link href={`/crm/messages/${c.id}`} style={{ display: "flex", gap: "0.6rem", alignItems: "center", width: "100%" }}>
                    <span className="av">{c.name.slice(0, 1).toUpperCase()}</span>
                    <span className="ws-conv-body">
                      <span className="ws-conv-top">
                        <b>{c.name}</b>
                        <span className="ws-conv-time">{new Date(c.last.created_at).toLocaleDateString()}</span>
                      </span>
                      <span className="ws-conv-last">{c.last.body.slice(0, 48)}</span>
                    </span>
                    {c.unread ? <span className="ws-badge">{c.unread}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>No conversations yet.</p>
          )}
        </div>
        <div className="ws-chat-main panel">
          <h2 style={{ marginTop: 0 }}>Start a new chat</h2>
          {candidates.length ? (
            <ul className="ws-conv">
              {candidates.map((c) => (
                <li key={c.id} className="ws-conv-item">
                  <Link href={`/crm/messages/${c.id}`}>{c.full_name || c.email}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>No candidate accounts yet. Candidates appear here once they have a portal login.</p>
          )}
        </div>
      </div>
    </>
  );
}
