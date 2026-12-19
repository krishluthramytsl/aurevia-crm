import Link from "next/link";
import { requireRole } from "@/lib/access";

type Note = { id: string; title: string; body: string | null; link: string | null; created_at: string };

export default async function Activity() {
  const { db } = await requireRole(["user"]);
  const { data } = await db
    .from("notifications")
    .select("id,title,body,link,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const notes = (data as Note[]) ?? [];

  return (
    <>
      <h1>Activity</h1>
      <p>Everything that happened on your account, newest first.</p>

      <section className="panel">
        {notes.length ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
            {notes.map((n) => {
              const inner = (
                <>
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  {n.body && <div style={{ fontSize: "0.85rem", color: "var(--ws-muted)" }}>{n.body}</div>}
                  <div style={{ fontSize: "0.75rem", color: "var(--ws-muted)" }}>{new Date(n.created_at).toLocaleString()}</div>
                </>
              );
              return (
                <li key={n.id} style={{ padding: "0.7rem 0", borderBottom: "1px solid var(--ws-border, #eee)" }}>
                  {n.link ? <Link href={n.link} style={{ textDecoration: "none", color: "inherit" }}>{inner}</Link> : inner}
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No activity yet.</p>
        )}
      </section>
    </>
  );
}
