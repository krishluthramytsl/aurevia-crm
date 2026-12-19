import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Buildings, TrendingUp, Target, Briefcase } from "@/components/crm/icons";
import { tally } from "../shared";
import { CreateClientModal } from "./create-client-modal";

const PILL: Record<string, string> = {
  active: "active",
  prospect: "new",
  inactive: "closed",
};

export default async function Clients({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const search = (query.q ?? "").trim();

  const [total, active, prospects, openJobs] = await Promise.all([
    tally(db.from("clients").select("*", { count: "exact", head: true })),
    tally(db.from("clients").select("*", { count: "exact", head: true }).eq("status", "active")),
    tally(db.from("clients").select("*", { count: "exact", head: true }).eq("status", "prospect")),
    tally(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "open")),
  ]);

  let q = db
    .from("clients")
    .select("id,name,industry,status,location,owner,created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(100);
  if (search) q = q.or(`name.ilike.%${search}%,industry.ilike.%${search}%,location.ilike.%${search}%`);
  const { data, error } = await q;
  const rows = error ? [] : data ?? [];

  // Open job-order counts per listed client (degrades to empty on a missing table).
  const ids = rows.map((r) => r.id);
  const jobCounts = new Map<string, number>();
  if (ids.length) {
    const { data: jobs } = await db
      .from("job_orders")
      .select("client_id")
      .in("client_id", ids)
      .eq("status", "open");
    for (const j of jobs ?? []) jobCounts.set(j.client_id as string, (jobCounts.get(j.client_id as string) ?? 0) + 1);
  }

  const cards = [
    { l: "Total Clients", v: total, ic: <Buildings /> },
    { l: "Active", v: active, ic: <TrendingUp /> },
    { l: "Prospects", v: prospects, ic: <Target /> },
    { l: "Open Job Orders", v: openJobs, ic: <Briefcase /> },
  ];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Clients</h1>
          <p>Company accounts you staff for — track status, contacts, and open requisitions.</p>
        </div>
        <CreateClientModal />
      </div>

      {query.status === "client-created" && <div className="notice ok" role="status">Client added.</div>}
      {query.status === "converted" && <div className="notice ok" role="status">Lead converted to a client.</div>}
      {query.status === "client-error" && <div className="notice err" role="alert">Could not add the client. Check the fields and try again.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change was rejected. Refresh and try again.</div>}

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <span className="ic">{c.ic}</span>
            <p className="label">{c.l}</p>
            <p className="value">{c.v}</p>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <form className="ws-search-form" action="/crm/clients" method="get">
          <input name="q" defaultValue={search} placeholder="Search company, industry or location…" aria-label="Search clients" />
          <Button type="submit" className="ghost">Search</Button>
        </form>
      </div>

      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Industry</th>
              <th>Status</th>
              <th>Location</th>
              <th>Open Jobs</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link className="text-link" href={`/crm/clients/${r.id}`}>{r.name}</Link></td>
                <td>{r.industry || "—"}</td>
                <td><span className={`pill ${PILL[r.status] || "new"}`}>{r.status}</span></td>
                <td>{r.location || "—"}</td>
                <td>{jobCounts.get(r.id as string) ?? 0}</td>
                <td>{r.owner ? String(r.owner).slice(0, 8) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No clients yet{search ? ` for “${search}”` : ""}. Add one to get started.</p>}
      </div>
    </>
  );
}
