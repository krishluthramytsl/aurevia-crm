import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/access";
import { Award, TrendingUp, AlertCircle, Refresh, Briefcase } from "@/components/crm/icons";
import { tally, money } from "../shared";
import { updatePlacement, updatePlacementStatus } from "./actions";

const TABS = ["all", "active", "completed"] as const;
const STATUSES = ["active", "completed", "backed_out", "refund"] as const;

const PILL: Record<string, string> = {
  active: "active",
  completed: "completed",
  backed_out: "no",
  refund: "closed",
};

// Supabase embedded to-one resources may arrive as an object or a 1-element array.
function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
}

export default async function Placements({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const tab = (TABS as readonly string[]).includes(query.tab ?? "") ? query.tab! : "all";
  const search = (query.q ?? "").trim().toLowerCase();

  const [activeCount, completedCount, backedOut, refund] = await Promise.all([
    tally(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "active")),
    tally(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "completed")),
    tally(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "backed_out")),
    tally(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "refund")),
  ]);

  // Total revenue — summed in JS (tally only counts); degrade to 0.
  let totalRevenue = 0;
  try {
    const { data: revRows, error } = await db.from("placements").select("revenue");
    if (!error) for (const r of revRows ?? []) totalRevenue += Number(r.revenue) || 0;
  } catch {
    totalRevenue = 0;
  }

  let q = db
    .from("placements")
    .select(
      "id,status,start_date,end_date,bill_rate,pay_rate,revenue,candidate:candidates(name),job:job_orders(title),client:clients(name)"
    )
    .order("created_at", { ascending: false })
    .limit(300);
  if (tab === "active") q = q.eq("status", "active");
  if (tab === "completed") q = q.eq("status", "completed");
  const { data, error } = await q;
  let rows = error ? [] : data ?? [];

  if (search) {
    rows = rows.filter((r) => {
      const cand = one<{ name?: string }>(r.candidate)?.name ?? "";
      const client = one<{ name?: string }>(r.client)?.name ?? "";
      const job = one<{ title?: string }>(r.job)?.title ?? "";
      return `${cand} ${client} ${job}`.toLowerCase().includes(search);
    });
  }

  const cards = [
    { l: "Active", v: activeCount, Icon: Briefcase },
    { l: "Completed", v: completedCount, Icon: Award },
    { l: "Total Revenue", v: money(totalRevenue), Icon: TrendingUp },
    { l: "Backed Out", v: backedOut, Icon: AlertCircle },
    { l: "With Refund", v: refund, Icon: Refresh },
  ];

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { tab, q: search, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/crm/placements?${s}` : "/crm/placements";
  };

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Placements</h1>
          <p>Every candidate placed on a job order — track status, rates and revenue through the engagement.</p>
        </div>
      </div>

      {query.status === "updated" && <div className="notice ok" role="status">Placement updated.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change was rejected. Refresh and try again.</div>}

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <span className="ic">
              <c.Icon />
            </span>
            <p className="label">{c.l}</p>
            <p className="value">{c.v}</p>
          </div>
        ))}
      </div>

      <div className="ws-toolbar">
        <div className="seg">
          {TABS.map((t) => (
            <Link key={t} href={qs({ tab: t })} className={tab === t ? "active" : ""}>
              {t === "all" ? "All" : t === "active" ? "Active" : "Completed"}
            </Link>
          ))}
        </div>
        <form className="ws-search-form" action="/crm/placements" method="get">
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={query.q ?? ""} placeholder="Search candidate, client or job…" aria-label="Search placements" />
          <Button type="submit" className="ghost">Search</Button>
        </form>
      </div>

      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Client</th>
              <th>Job Title</th>
              <th>Start</th>
              <th>End</th>
              <th>Bill Rate</th>
              <th>Pay Rate</th>
              <th>Revenue</th>
              <th>Status</th>
              <th>Edit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const id = r.id as string;
              const cand = one<{ name?: string }>(r.candidate);
              const client = one<{ name?: string }>(r.client);
              const job = one<{ title?: string }>(r.job);
              const status = String(r.status ?? "active");
              return (
                <tr key={id}>
                  <td>{cand?.name || "—"}</td>
                  <td>{client?.name || "—"}</td>
                  <td>{job?.title || "—"}</td>
                  <td>{fmtDate(r.start_date as string | null)}</td>
                  <td>{fmtDate(r.end_date as string | null)}</td>
                  <td>{r.bill_rate != null ? money(Number(r.bill_rate)) : "—"}</td>
                  <td>{r.pay_rate != null ? money(Number(r.pay_rate)) : "—"}</td>
                  <td>{r.revenue != null ? money(Number(r.revenue)) : "—"}</td>
                  <td>
                    <form className="form inline" action={updatePlacementStatus}>
                      <input type="hidden" name="id" value={id} />
                      <select name="status" defaultValue={status} aria-label="Status">
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s.replace("_", " ")}</option>
                        ))}
                      </select>
                      <Button type="submit" className="ghost">Set</Button>
                    </form>
                    <span className={`pill ${PILL[status] || "new"}`}>{status.replace("_", " ")}</span>
                  </td>
                  <td>
                    <form className="form inline" action={updatePlacement}>
                      <input type="hidden" name="id" value={id} />
                      <input name="bill_rate" type="number" min={0} step="0.01" defaultValue={r.bill_rate ?? ""} placeholder="Bill" aria-label="Bill rate" style={{ width: "5.5rem" }} />
                      <input name="pay_rate" type="number" min={0} step="0.01" defaultValue={r.pay_rate ?? ""} placeholder="Pay" aria-label="Pay rate" style={{ width: "5.5rem" }} />
                      <input name="revenue" type="number" min={0} step="0.01" defaultValue={r.revenue ?? ""} placeholder="Revenue" aria-label="Revenue" style={{ width: "6.5rem" }} />
                      <input name="end_date" type="date" defaultValue={(r.end_date as string | null) ?? ""} aria-label="End date" />
                      <Button type="submit">Save</Button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p>No placements to display{search ? ` for “${query.q}”` : ""}.</p>}
      </div>
    </>
  );
}
