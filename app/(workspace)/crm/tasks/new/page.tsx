import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { createTask } from "../actions";

const TYPES = [
  { key: "general", label: "General" },
  { key: "support", label: "Support" },
  { key: "resume", label: "Resume Building" },
] as const;

export default async function NewTask({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const [{ db }, { type, status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const active = (["general", "support", "resume"] as const).includes(type as "general") ? type! : "general";

  const { data: recentData } = await db
    .from("tasks")
    .select("id,title,priority,task_type,status,due_date")
    .order("created_at", { ascending: false })
    .limit(8);
  const recent = recentData ?? [];

  const { data: candData } = await db.rpc("staff_list_candidates");
  const candidates = (candData as { id: string; full_name: string | null; email: string }[] | null) ?? [];

  return (
    <>
      <h1>Create Task</h1>
      <p>Raise a task for a candidate or for an internal team.</p>

      {status === "created" && <div className="notice ok" role="status">Task created.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save the task. The tasks table may not be set up yet.</div>}

      <div className="seg">
        {TYPES.map((t) => (
          <Link key={t.key} href={`/crm/tasks/new?type=${t.key}`} className={active === t.key ? "active" : ""}>
            {t.label}
          </Link>
        ))}
      </div>

      <div className="panel">
        <form className="form" action={createTask}>
          <input type="hidden" name="task_type" value={active} />

          <fieldset className="ws-toggle">
            <legend>This task relates to</legend>
            <label className="ws-radio">
              <input type="radio" name="audience" value="candidate" defaultChecked /> Candidate-related
            </label>
            <label className="ws-radio">
              <input type="radio" name="audience" value="admin_it_hr" /> Admin / IT / HR
            </label>
          </fieldset>

          <div className="form two">
            <label>
              Category
              <input name="category" maxLength={120} placeholder="e.g. Follow-up, Documentation" />
            </label>
            <label>
              Priority
              <select name="priority" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>

          <label>
            Title
            <input name="title" required maxLength={200} placeholder="Short summary of the task" />
          </label>
          <label>
            Description
            <textarea name="description" rows={4} maxLength={4000} placeholder="Details, context, links…" />
          </label>

          <div className="form two">
            <label>
              Due Date
              <input type="date" name="due_date" />
            </label>
            <label>
              Send To
              <input name="send_to" maxLength={200} placeholder="Person or team" />
            </label>
          </div>

          <label>
            Assign to candidate (optional — shows in their portal)
            <select name="assigned_profile" defaultValue="">
              <option value="">Not assigned to a candidate</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
              ))}
            </select>
          </label>

          <div><Button type="submit">Create Task</Button></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Recent tasks</h2>
        {recent.length ? (
          <table>
            <thead><tr><th>Title</th><th>Type</th><th>Priority</th><th>Status</th><th>Due</th></tr></thead>
            <tbody>
              {recent.map((t) => (
                <tr key={t.id}>
                  <td>{t.title}</td>
                  <td>{t.task_type}</td>
                  <td>{t.priority}</td>
                  <td><span className={`pill ${t.status === "done" ? "qualified" : t.status === "in_progress" ? "contacted" : "new"}`}>{t.status}</span></td>
                  <td>{t.due_date ? new Date(t.due_date as string).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No tasks yet. Created tasks will appear here.</p>
        )}
      </div>
    </>
  );
}
