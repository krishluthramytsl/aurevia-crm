import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { updateTaskStatus } from "../actions";

const PILL: Record<string, string> = { open: "new", in_progress: "contacted", done: "qualified" };

export default async function MyTasks({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);

  const { data } = await db
    .from("tasks")
    .select("id,title,description,category,priority,due_date,status,created_at")
    .eq("assigned_profile", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = data ?? [];

  return (
    <>
      <h1>My Tasks</h1>
      <p>Action items your advisor assigned to you. Mark them done as you complete them.</p>

      {status === "updated" && <div className="notice ok" role="status">Task updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not update the task.</div>}

      <div className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Task</th><th>Priority</th><th>Due</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.title}</b>
                    {r.description && <div style={{ color: "var(--ws-muted)", fontSize: "0.82rem" }}>{r.description}</div>}
                  </td>
                  <td>{r.priority}</td>
                  <td>{r.due_date ? new Date(r.due_date as string).toLocaleDateString() : "—"}</td>
                  <td><span className={`pill ${PILL[r.status] || "new"}`}>{String(r.status).replace("_", " ")}</span></td>
                  <td>
                    {r.status !== "done" && (
                      <form action={updateTaskStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value={r.status === "open" ? "in_progress" : "done"} />
                        <Button type="submit" className="ghost">
                          {r.status === "open" ? "Start" : "Mark done"}
                        </Button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No tasks assigned yet.</p>
        )}
      </div>
    </>
  );
}
