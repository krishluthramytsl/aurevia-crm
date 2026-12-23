import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { seedOnboarding, toggleTask } from "./actions";

type Joining = { id: string; title: string | null; candidate_id: string; join_date: string | null; status: string };
type Task = { id: string; joining_id: string; label: string; done: boolean; sort: number };
type Profile = { id: string; full_name: string | null };

export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: js }, { data: ts }, { data: ps }] = await Promise.all([
    db.from("joinings").select("id,title,candidate_id,join_date,status").order("join_date", { ascending: true }).limit(1000),
    db.from("onboarding_tasks").select("id,joining_id,label,done,sort").order("sort", { ascending: true }).limit(20000),
    db.from("profiles").select("id,full_name").limit(100000),
  ]);
  const joinings = (js as Joining[]) ?? [];
  const tasks = (ts as Task[]) ?? [];
  const name = new Map(((ps as Profile[]) ?? []).map((p) => [p.id, p.full_name]));
  const tasksByJoining = new Map<string, Task[]>();
  for (const t of tasks) (tasksByJoining.get(t.joining_id) ?? tasksByJoining.set(t.joining_id, []).get(t.joining_id)!).push(t);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Onboarding</h1>
          <p>Track joining checklists. Seed India-standard steps, then tick as completed.</p>
        </div>
      </div>
      {status === "seeded" && <div className="notice ok" role="status">Checklist added.</div>}
      {status === "saved" && <div className="notice ok" role="status">Saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      {joinings.length ? (
        joinings.map((j) => {
          const items = tasksByJoining.get(j.id) ?? [];
          const done = items.filter((i) => i.done).length;
          return (
            <section className="panel" key={j.id}>
              <h2 style={{ marginTop: 0 }}>
                {name.get(j.candidate_id) || "Candidate"} — {j.title || "Role"}{" "}
                <span className={`pill ${j.status}`}>{j.status}</span>
              </h2>
              <p style={{ fontSize: "0.85rem", color: "var(--ws-muted)" }}>
                {j.join_date ? `Joins ${new Date(j.join_date).toLocaleDateString()}` : "No join date"}
                {items.length ? ` · ${done}/${items.length} done` : ""}
              </p>
              {items.length ? (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {items.map((t) => (
                    <li key={t.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.25rem 0" }}>
                      <form action={toggleTask}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="done" value={(!t.done).toString()} />
                        <SubmitButton pendingLabel="…">{t.done ? "☑" : "☐"}</SubmitButton>
                      </form>
                      <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <form action={seedOnboarding}>
                  <input type="hidden" name="joining_id" value={j.id} />
                  <SubmitButton pendingLabel="Adding…">Add onboarding checklist</SubmitButton>
                </form>
              )}
            </section>
          );
        })
      ) : (
        <section className="panel"><p>No joinings yet. Confirm an accepted offer first.</p></section>
      )}
    </>
  );
}
