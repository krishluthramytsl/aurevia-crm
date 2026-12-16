import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Briefcase, Clock, Award, User } from "@/components/crm/icons";
import { tally, money } from "../shared";
import { CreateJobModal } from "./create-job-modal";

const TABS = ["all", "open", "filled"] as const;
const STATUS_PILL: Record<string, string> = {
  open: "qualified",
  on_hold: "contacted",
  filled: "completed",
  closed: "closed",
};
const PRIORITY_PILL: Record<string, string> = {
  high: "no",
  medium: "contacted",
  low: "active",
};
const TYPE_LABEL: Record<string, string> = {
  fulltime: "Full-time",
  contract: "Contract",
  contract_to_hire: "Contract-to-hire",
};

function rateRange(min: number | null, max: number | null): string {
  if (min != null && max != null) return `${money(min)}–${money(max)}`;
  if (min != null) return `${money(min)}+`;
  if (max != null) return `up to ${money(max)}`;
  return "—";
}

export default async function Jobs({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const tab = (TABS as readonly string[]).includes(query.tab ?? "") ? query.tab! : "all";
  const search = (query.q ?? "").trim();

  const [openCount, onHold, filled, openingsRows, clientsRes] = await Promise.all([
    tally(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "open")),
    tally(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "on_hold")),
    tally(db.from("job_orders").select("*", { count: "exact", head: true }).eq("status", "filled")),
    db.from("job_orders").select("openings"),
    db.from("clients").select("id,name").order("name").limit(500),
  ]);
  const clients = clientsRes.error ? [] : clientsRes.data ?? [];
  const clientNames = new Map<string, string>();
  for (const c of clients) clientNames.set(c.id as string, c.name as string);
  const totalOpenings = openingsRows.error
    ? 0
    : (openingsRows.data ?? []).reduce((sum, r) => sum + (Number(r.openings) || 0), 0);

  let q = db
    .from("job_orders")
    .select("id,client_id,title,employment_type,openings,min_rate,max_rate,status,priority,created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(100);
  if (tab === "open") q = q.eq("status", "open");
  if (tab === "filled") q = q.eq("status", "filled");
  if (search) q = q.ilike("title", `%${search}%`);
  const { data, error } = await q;
  const rows = error ? [] : data ?? [];

  const cards = [
    { l: "Open", v: openCount, ic: <Briefcase /> },
    { l: "On Hold", v: onHold, ic: <Clock /> },
    { l: "Filled", v: filled, ic: <Award /> },
    { l: "Total Openings", v: totalOpenings, ic: <User /> },
  ];

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { tab, q: search, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/crm/jobs?${s}` : "/crm/jobs";
  };

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Job Orders</h1>
          <p>Open requisitions across every client — priority, rates, and fill status at a glance.</p>
        </div>
        <CreateJobModal clients={clients as { id: string; name: string }[]} />
      </div>

      {query.status === "job-created" && <div className="notice ok" role="status">Job order created.</div>}
      {query.status === "job-error" && <div className="notice err" role="alert">Could not create the job order. Check the fields and try again.</div>}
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

      <div className="ws-toolbar">
        <div className="seg">
          {TABS.map((t) => (
            <Link key={t} href={qs({ tab: t })} className={tab === t ? "active" : ""}>
              {t === "all" ? "All" : t === "open" ? "Open" : "Filled"}
            </Link>
          ))}
        </div>
        <form className="ws-search-form" action="/crm/jobs" method="get">
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={search} placeholder="Search job title…" aria-label="Search job orders" />
          <Button type="submit" className="ghost">Search</Button>
        </form>
      </div>

      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Client</th>
              <th>Type</th>
              <th>Openings</th>
              <th>Rate</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link className="text-link" href={`/crm/jobs/${r.id}`}>{r.title}</Link></td>
                <td>{r.client_id ? (
                  <Link className="text-link" href={`/crm/clients/${r.client_id}`}>{clientNames.get(r.client_id as string) || "—"}</Link>
                ) : "—"}</td>
                <td>{TYPE_LABEL[r.employment_type] || r.employment_type}</td>
                <td>{r.openings ?? 0}</td>
                <td>{rateRange(r.min_rate as number | null, r.max_rate as number | null)}</td>
                <td><span className={`pill ${PRIORITY_PILL[r.priority] || "new"}`}>{r.priority}</span></td>
                <td><span className={`pill ${STATUS_PILL[r.status] || "new"}`}>{String(r.status).replace("_", " ")}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No job orders{search ? ` for “${search}”` : ""} yet.</p>}
      </div>
    </>
  );
}
