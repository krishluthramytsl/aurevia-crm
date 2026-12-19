import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { addProjectCandidate, moveProjectCandidate, setProjectStatus } from "../actions";

const STAGES = ["sourced", "contacted", "interested", "screening", "submitted", "offer", "joined"] as const;
type Stage = (typeof STAGES)[number];

const STAGE_LABEL: Record<Stage, string> = {
  sourced: "Sourced",
  contacted: "Contacted",
  interested: "Interested",
  screening: "Screening",
  submitted: "Submitted",
  offer: "Offer",
  joined: "Joined",
};

const TYPE_LABEL: Record<string, string> = {
  job: "Job",
  client: "Client",
  talent_pool: "Talent pool",
  campus: "Campus",
};
const STATUS_PILL: Record<string, string> = {
  active: "qualified",
  paused: "contacted",
  closed: "closed",
};

type Candidate = { id: string; full_name: string | null; email: string };
type Row = {
  id: string;
  candidate_id: string;
  stage: string;
  rating: number | null;
  next_action_date: string | null;
};

export default async function ProjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { id }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const { data: project } = await db
    .from("projects")
    .select("id,name,project_type,status,target_hires,created_at")
    .eq("id", id)
    .maybeSingle();

  if (!project) {
    return (
      <div className="ws-head">
        <div>
          <h1>Project not found</h1>
          <p>This project may have been removed, or the projects module is not set up yet.</p>
        </div>
        <Button asChild className="ghost"><Link href="/crm/projects">← Back to Projects</Link></Button>
      </div>
    );
  }

  const [{ data: cands, error: candidateError }, rowsRes] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db
      .from("project_candidates")
      .select("id,candidate_id,stage,rating,next_action_date")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (candidateError || rowsRes.error) return <div className="notice err" role="alert">The candidate pipeline could not be loaded. Try again.</div>;
  const candidates = (cands as Candidate[]) ?? [];
  const rows = (rowsRes.data ?? []) as Row[];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));

  // Candidates not yet in this project, for the add picker.
  const inProject = new Set(rows.map((r) => r.candidate_id));
  const available = candidates.filter((c) => !inProject.has(c.id));

  const byStage: Record<Stage, Row[]> = {
    sourced: [], contacted: [], interested: [], screening: [], submitted: [], offer: [], joined: [],
  };
  for (const r of rows) {
    const s = (r.stage as Stage) ?? "sourced";
    if (byStage[s]) byStage[s].push(r);
  }

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{project.name}</h1>
          <p>
            <span className={`pill ${STATUS_PILL[project.status] || "new"}`}>{project.status}</span>
            {" · "}{TYPE_LABEL[project.project_type] || project.project_type}
            {project.target_hires != null ? ` · target ${project.target_hires} hires` : ""}
            {` · ${rows.length} candidates`}
          </p>
        </div>
        <Button asChild className="ghost"><Link href="/crm/projects">← Back to Projects</Link></Button>
      </div>

      {query.status === "updated" && <div className="notice ok" role="status">Project status updated.</div>}
      {query.status === "added" && <div className="notice ok" role="status">Candidate added to the project.</div>}
      {query.status === "moved" && <div className="notice ok" role="status">Candidate stage updated.</div>}
      {query.status === "dupe" && <div className="notice err" role="alert">That candidate is already in this project.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change was rejected. Refresh and try again.</div>}

      <div className="panel">
        <form className="form inline" action={setProjectStatus}>
          <input type="hidden" name="project" value={id} />
          <label>Project status
            <select name="status" defaultValue={project.status}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <SubmitButton>Update status</SubmitButton>
        </form>
      </div>
      {project.status === "active" ? <div className="panel">
        <h2 style={{ marginTop: 0 }}>Add a candidate</h2>
        {available.length ? (
          <form className="form inline" action={addProjectCandidate}>
            <input type="hidden" name="project" value={id} />
            <label>
              Candidate
              <select name="candidate" required defaultValue="">
                <option value="" disabled>Select a candidate…</option>
                {available.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                ))}
              </select>
            </label>
            <SubmitButton pendingLabel="Adding…">Add to project</SubmitButton>
          </form>
        ) : (
          <p style={{ margin: 0 }}>{candidates.length ? "Every candidate account is already in this project." : "No active candidate accounts yet."}</p>
        )}
      </div> : <p>Activate the project to add or move candidates.</p>}

      <div className="kanban">
        {STAGES.map((stage, i) => {
          const list = byStage[stage];
          const prev = i > 0 ? STAGES[i - 1] : null;
          const next = i < STAGES.length - 1 ? STAGES[i + 1] : null;
          return (
            <div className="kanban-col" key={stage}>
              <div className="kanban-head">
                <span>{STAGE_LABEL[stage]}</span>
                <span className="kanban-count">{list.length}</span>
              </div>
              {list.map((r) => (
                <div className="kanban-card" key={r.id}>
                  <strong>{nameOf.get(r.candidate_id) || "Unknown candidate"}</strong>
                  <div style={{ color: "var(--ws-muted)", fontSize: "0.78rem", marginTop: "0.2rem" }}>
                    {r.rating != null ? `★ ${r.rating}/5` : "Unrated"}
                    {r.next_action_date ? ` · next ${new Date(r.next_action_date).toLocaleDateString()}` : ""}
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.55rem", flexWrap: "wrap" }}>
                    {project.status === "active" && prev && (
                      <form action={moveProjectCandidate}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="project" value={id} />
                        <input type="hidden" name="stage" value={prev} />
                        <Button type="submit" className="ghost">← {STAGE_LABEL[prev]}</Button>
                      </form>
                    )}
                    {project.status === "active" && next && (
                      <form action={moveProjectCandidate}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="project" value={id} />
                        <input type="hidden" name="stage" value={next} />
                        <Button type="submit">{STAGE_LABEL[next]} →</Button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
              {!list.length && (
                <p style={{ color: "var(--ws-muted)", fontSize: "0.8rem", margin: 0 }}>No candidates.</p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
