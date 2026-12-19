import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { Briefcase, Target, TrendingUp, Award } from "@/components/crm/icons";
import { createProject } from "./actions";

type Project = {
  id: string;
  name: string;
  project_type: string;
  status: string;
  target_hires: number | null;
  created_at: string;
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

export default async function Projects({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const { data, error } = await db
    .from("projects")
    .select("id,name,project_type,status,target_hires,created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return <div className="notice err" role="alert">Projects could not be loaded. Check database setup and permissions.</div>;
  const projects = (data ?? []) as Project[];

  const active = projects.filter((p) => p.status === "active").length;
  const paused = projects.filter((p) => p.status === "paused").length;
  const closed = projects.filter((p) => p.status === "closed").length;
  const targetTotal = projects.reduce((n, p) => n + (p.target_hires ?? 0), 0);

  const cards = [
    { l: "Active Projects", v: active, Icon: Briefcase },
    { l: "Paused", v: paused, Icon: Target },
    { l: "Closed", v: closed, Icon: Award },
    { l: "Target Hires", v: targetTotal, Icon: TrendingUp },
  ];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Projects</h1>
          <p>Group candidates into hiring workspaces and move each through the recruiting pipeline.</p>
        </div>
      </div>

      {status === "created" && <div className="notice ok" role="status">Project created.</div>}
      {status === "error" && <div className="notice err" role="alert">The change was rejected. Check the fields and try again.</div>}

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <span className="ic"><c.Icon /></span>
            <p className="label">{c.l}</p>
            <p className="value">{c.v}</p>
          </div>
        ))}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>New project</h2>
        <form className="form" action={createProject}>
          <div className="form two">
            <label>Name<input name="name" required maxLength={200} placeholder="Q1 Java Hiring" /></label>
            <label>
              Type
              <select name="project_type" defaultValue="job">
                <option value="job">Job</option>
                <option value="client">Client</option>
                <option value="talent_pool">Talent pool</option>
                <option value="campus">Campus</option>
              </select>
            </label>
            <label>Target hires<input name="target_hires" type="number" min={0} max={100000} placeholder="5" /></label>
          </div>
          <div><SubmitButton pendingLabel="Creating…">Create project</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>All projects</h2>
        {projects.length ? (
          <table>
            <thead>
              <tr><th>Name</th><th>Type</th><th>Target</th><th>Status</th><th>Created</th></tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td><Link className="text-link" href={`/crm/projects/${p.id}`}>{p.name}</Link></td>
                  <td>{TYPE_LABEL[p.project_type] || p.project_type}</td>
                  <td>{p.target_hires ?? "—"}</td>
                  <td><span className={`pill ${STATUS_PILL[p.status] || "new"}`}>{p.status}</span></td>
                  <td>{p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No projects yet. Create one above to start a hiring pipeline.</p>
        )}
      </div>
    </>
  );
}
