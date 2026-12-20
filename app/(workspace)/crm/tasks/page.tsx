import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { setTaskStatus } from "./actions";

type Task = {
  id: string;
  title: string;
  priority: string;
  status: string;
  due_date: string | null;
  category: string | null;
  audience: string;
};

const STATUSES = ["open", "in_progress", "done"];

export default async function Tasks({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; filter?: string }>;
}) {
  const [{ db }, sp] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const filter = STATUSES.includes(sp.filter ?? "") ? sp.filter! : "";

  let query = db
    .from("tasks")
    .select("id,title,priority,status,due_date,category,audience")
    .order("created_at", { ascending: false })
    .limit(500);
  if (filter) query = query.eq("status", filter);
  const { data } = await query;
  const rows = (data as Task[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Tasks</h1>
          <p>Internal task queue. Filter by status, advance with the buttons.</p>
        </div>
        <Link className="btn-primary" href="/crm/tasks/new">New task</Link>
      </div>
      {sp.status === "updated" && <div className="notice ok" role="status">Task updated.</div>}
      {sp.status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <nav className="panel" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <Link className={`pill ${!filter ? "active" : ""}`} href="/crm/tasks">All</Link>
        {STATUSES.map((s) => (
          <Link key={s} className={`pill ${filter === s ? "active" : ""}`} href={`/crm/tasks?filter=${s}`}>{s.replace("_", " ")}</Link>
        ))}
      </nav>

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Title</th><th>Priority</th><th>Due</th><th>Status</th><th>Advance</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>{t.title}{t.category ? <span style={{ color: "var(--ws-muted)" }}> · {t.category}</span> : null}</td>
                  <td><span className={`pill ${t.priority}`}>{t.priority}</span></td>
                  <td>{t.due_date || "—"}</td>
                  <td><span className={`pill ${t.status}`}>{t.status.replace("_", " ")}</span></td>
                  <td style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                    {STATUSES.filter((s) => s !== t.status).map((s) => (
                      <form key={s} action={setTaskStatus}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="status" value={s} />
                        <SubmitButton pendingLabel="…">{s.replace("_", " ")}</SubmitButton>
                      </form>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No tasks{filter ? ` with status “${filter}”` : ""}.</p>
        )}
      </section>
    </>
  );
}
