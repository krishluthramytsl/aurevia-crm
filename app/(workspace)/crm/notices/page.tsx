import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createNotice, togglePin, deleteNotice } from "./actions";

type Notice = { id: string; title: string; body: string | null; pinned: boolean; created_at: string };

export default async function Notices({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("notices")
    .select("id,title,body,pinned,created_at")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data as Notice[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Notice board</h1>
          <p>Post notices for the team. Pinned notices show first.</p>
        </div>
      </div>
      {status === "created" && <div className="notice ok" role="status">Notice posted.</div>}
      {status === "updated" && <div className="notice ok" role="status">Notice updated.</div>}
      {status === "deleted" && <div className="notice ok" role="status">Notice deleted.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New notice</h2>
        <form className="form" action={createNotice}>
          <label>Title<input name="title" required maxLength={200} /></label>
          <label>Body<textarea name="body" rows={3} maxLength={4000} /></label>
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input type="checkbox" name="pinned" value="on" /> Pin to top
          </label>
          <div><SubmitButton pendingLabel="Posting…">Post notice</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Notices</h2>
        {rows.length ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.8rem" }}>
            {rows.map((n) => (
              <li key={n.id} style={{ borderBottom: "1px solid var(--ws-border, #eee)", paddingBottom: "0.8rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <strong>{n.pinned ? "📌 " : ""}{n.title}</strong>
                  <span style={{ color: "var(--ws-muted)", fontSize: "0.8rem" }}>{new Date(n.created_at).toLocaleDateString()}</span>
                </div>
                {n.body && <p style={{ margin: "0.3rem 0 0", whiteSpace: "pre-wrap" }}>{n.body}</p>}
                <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem" }}>
                  <form action={togglePin}>
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="pinned" value={String(n.pinned)} />
                    <SubmitButton pendingLabel="…">{n.pinned ? "Unpin" : "Pin"}</SubmitButton>
                  </form>
                  <form action={deleteNotice}>
                    <input type="hidden" name="id" value={n.id} />
                    <SubmitButton pendingLabel="…">Delete</SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>No notices yet.</p>
        )}
      </section>
    </>
  );
}
