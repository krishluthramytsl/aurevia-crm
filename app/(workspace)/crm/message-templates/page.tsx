import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { addTemplate, deleteTemplate } from "./actions";

type Tpl = { id: string; title: string; body: string; created_at: string };

export default async function MessageTemplates({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db.from("message_templates").select("id,title,body,created_at").order("title").limit(500);
  const templates = (data as Tpl[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Message templates</h1>
          <p>Canned replies for candidate conversations. Pick one in a thread to send it as-is. <Link href="/crm/messages">← Conversations</Link></p>
        </div>
      </div>
      {status === "added" && <div className="notice ok" role="status">Template added.</div>}
      {status === "deleted" && <div className="notice ok" role="status">Template deleted.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New template</h2>
        <form className="form" action={addTemplate}>
          <label>Title<input name="title" required maxLength={160} placeholder="Interview invite" /></label>
          <label>Body<textarea name="body" rows={3} required maxLength={4000} placeholder="Hi, we'd love to invite you to interview…" /></label>
          <div><SubmitButton pendingLabel="Saving…">Add template</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Templates</h2>
        {templates.length ? templates.map((t) => (
          <div key={t.id} style={{ borderTop: "1px solid var(--ws-border,#eee)", paddingTop: "0.7rem", marginTop: "0.7rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
              <strong>{t.title}</strong>
              <form action={deleteTemplate}>
                <input type="hidden" name="id" value={t.id} />
                <SubmitButton className="ghost" pendingLabel="…">Delete</SubmitButton>
              </form>
            </div>
            <p style={{ whiteSpace: "pre-wrap", color: "var(--ws-muted)" }}>{t.body}</p>
          </div>
        )) : <p>No templates yet. Add one above.</p>}
      </section>
    </>
  );
}
