import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { setConcernStatus } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Concern = {
  id: string;
  profile_id: string;
  subject: string;
  category: string | null;
  description: string | null;
  status: string;
  created_at: string;
};

const NEXT: Record<string, string[]> = {
  open: ["in_progress", "resolved"],
  in_progress: ["resolved", "open"],
  resolved: ["open"],
};

export default async function ConcernQueue({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: concerns }, { data: cands }] = await Promise.all([
    db.from("concerns").select("id,profile_id,subject,category,description,status,created_at").order("status", { ascending: true }).order("created_at", { ascending: false }).limit(500),
    db.rpc("staff_list_candidates"),
  ]);
  const rows = (concerns as Concern[]) ?? [];
  const nameOf = new Map(((cands as Candidate[]) ?? []).map((c) => [c.id, c.full_name || c.email]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Concern queue</h1>
          <p>All raised concerns. Resolve one and the person is notified.</p>
        </div>
      </div>
      {status === "done" && <div className="notice ok" role="status">Concern updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      {rows.length ? (
        rows.map((c) => (
          <section className="panel" key={c.id}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
              <strong>{c.subject}</strong>
              <span className={`pill ${c.status}`}>{c.status.replace("_", " ")}</span>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>
              {nameOf.get(c.profile_id) || c.profile_id.slice(0, 8)}
              {c.category ? ` · ${c.category}` : ""} · {new Date(c.created_at).toLocaleDateString()}
            </div>
            {c.description && <p style={{ margin: "0.4rem 0", whiteSpace: "pre-wrap" }}>{c.description}</p>}
            <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
              {(NEXT[c.status] ?? []).map((s) => (
                <form key={s} action={setConcernStatus}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="status" value={s} />
                  <SubmitButton pendingLabel="…">Mark {s.replace("_", " ")}</SubmitButton>
                </form>
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="panel"><p>No concerns.</p></div>
      )}
    </>
  );
}
