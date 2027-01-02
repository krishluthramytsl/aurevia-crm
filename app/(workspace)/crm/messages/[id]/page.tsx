import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { sendStaffMessage } from "../actions";

type Cand = { id: string; full_name: string | null; email: string };
type Msg = { id: string; sender_id: string; body: string; created_at: string; job_order_id: string | null };
type Tpl = { id: string; title: string };

function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

export default async function Thread({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; job?: string }>;
}) {
  const [{ db, profile }, { id }, { status, job }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const [{ data: msgData }, { data: candData }, { data: subData }, { data: tplData }] = await Promise.all([
    db.from("messages").select("id,sender_id,body,created_at,job_order_id").eq("candidate_id", id).order("created_at", { ascending: true }).limit(500),
    db.rpc("staff_list_candidates"),
    db.from("submissions").select("job_order_id,job:job_orders(title)").eq("candidate_id", id).limit(200),
    db.from("message_templates").select("id,title").order("title").limit(200),
  ]);
  const allRows = (msgData as Msg[] | null) ?? [];
  const attachBy = new Map<string, { id: string; label: string; url: string }[]>();
  if (allRows.length) {
    const { data: att } = await db.from("message_attachments").select("id,message_id,label,url").in("message_id", allRows.map((m) => m.id));
    for (const a of ((att as { id: string; message_id: string; label: string; url: string }[] | null) ?? []))
      (attachBy.get(a.message_id) ?? attachBy.set(a.message_id, []).get(a.message_id)!).push({ id: a.id, label: a.label, url: a.url });
  }
  const candidates = (candData as Cand[] | null) ?? [];
  const cand = candidates.find((c) => c.id === id);
  const name = cand ? cand.full_name || cand.email : "Candidate";
  const templates = (tplData as Tpl[] | null) ?? [];

  // Jobs this candidate is linked to (for thread filter + message tagging).
  const jobTitle = new Map<string, string>();
  for (const s of ((subData as { job_order_id: string; job: unknown }[] | null) ?? [])) {
    const t = one<{ title?: string }>(s.job as never)?.title;
    if (s.job_order_id) jobTitle.set(s.job_order_id, t || "Role");
  }
  const activeJob = job && jobTitle.has(job) ? job : "";
  const rows = activeJob ? allRows.filter((m) => m.job_order_id === activeJob) : allRows;

  // Mark candidate -> staff messages read.
  await db.from("messages").update({ read: true }).eq("candidate_id", id).eq("read", false).eq("sender_id", id);

  const base = `/crm/messages/${id}`;
  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{name}</h1>
          <p><Link href="/crm/messages">← All conversations</Link></p>
        </div>
      </div>

      {status === "sent" && <div className="notice ok" role="status">Reply sent.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not send — type a message or pick a template.</div>}

      {jobTitle.size > 0 && (
        <nav className="panel" style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", padding: "0.5rem" }}>
          <Link href={base} className={`pill ${activeJob ? "" : "qualified"}`}>All messages</Link>
          {[...jobTitle.entries()].map(([jid, title]) => (
            <Link key={jid} href={`${base}?job=${jid}`} className={`pill ${activeJob === jid ? "qualified" : ""}`}>{title}</Link>
          ))}
        </nav>
      )}

      <div className="panel">
        <div className="ws-thread">
          {rows.length ? (
            rows.map((m) => {
              const mine = m.sender_id === profile.id || m.sender_id !== id;
              return (
                <div key={m.id} className={`ws-bubble${mine ? " mine" : ""}`}>
                  <span className="ws-bubble-body">{m.body}</span>
                  {(attachBy.get(m.id) ?? []).map((a) => (
                    <a key={a.id} className="ws-bubble-body" href={a.url} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: "0.82rem", textDecoration: "underline" }}>📎 {a.label}</a>
                  ))}
                  <span className="ws-bubble-time">
                    {m.job_order_id && jobTitle.get(m.job_order_id) ? `[${jobTitle.get(m.job_order_id)}] · ` : ""}
                    {new Date(m.created_at).toLocaleString()}
                  </span>
                </div>
              );
            })
          ) : (
            <p>No messages {activeJob ? "for this role" : "yet"}. Send the first message below.</p>
          )}
        </div>
        <form className="form" action={sendStaffMessage} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="candidate_id" value={id} />
          <div className="form two">
            <label>Link to role
              <select name="job_order_id" defaultValue={activeJob}>
                <option value="">— none —</option>
                {[...jobTitle.entries()].map(([jid, title]) => <option key={jid} value={jid}>{title}</option>)}
              </select>
            </label>
            <label>Template (used if message is empty)
              <select name="template_id" defaultValue="">
                <option value="">— none —</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </label>
          </div>
          <label>Reply<textarea name="body" rows={3} maxLength={4000} placeholder="Type your reply, or leave blank to send the chosen template…" /></label>
          <div className="form two">
            <label>Attachment label<input name="attach_label" maxLength={200} placeholder="e.g. Offer letter" /></label>
            <label>Attachment URL<input name="attach_url" type="url" maxLength={1000} placeholder="https://…" /></label>
          </div>
          <div><Button type="submit">Send</Button></div>
        </form>
        <p style={{ fontSize: "0.8rem", color: "var(--ws-muted)" }}><Link href="/crm/message-templates">Manage templates</Link></p>
      </div>
    </>
  );
}
