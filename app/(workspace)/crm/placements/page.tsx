import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/access";
import { Award, TrendingUp, AlertCircle, Refresh, Briefcase } from "@/components/crm/icons";
import { tally, money } from "../shared";
import { SubmitButton } from "@/components/ui/submit-button";
import { placeSubmission, updatePlacement, updatePlacementStatus, addSplit, removeSplit } from "./actions";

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

  // Fee splits for the visible placements, grouped by placement.
  type Split = { id: string; placement_id: string; partner: string; role: string | null; pct: number };
  const splitsByPlacement = new Map<string, Split[]>();
  const visibleIds = rows.map((r) => r.id as string);
  if (visibleIds.length) {
    const { data: splitRows } = await db
      .from("placement_splits")
      .select("id,placement_id,partner,role,pct")
      .in("placement_id", visibleIds);
    for (const s of (splitRows as Split[]) ?? []) {
      const arr = splitsByPlacement.get(s.placement_id) ?? [];
      arr.push(s);
      splitsByPlacement.set(s.placement_id, arr);
    }
  }

  // Submissions ready to convert: at interview/offer stage and not already placed.
  const [{ data: elig }, { data: placedRows }, { data: candRows }, { data: jobRows }] = await Promise.all([
    db.from("submissions").select("id,stage,candidate_id,job_order_id").in("stage", ["interview", "offer"]).limit(500),
    db.from("placements").select("submission_id"),
    db.from("candidates").select("id,name").limit(100000),
    db.from("job_orders").select("id,title").limit(100000),
  ]);
  const placedSet = new Set((placedRows ?? []).map((p) => p.submission_id as string));
  const candName = new Map(((candRows as { id: string; name: string }[]) ?? []).map((c) => [c.id, c.name]));
  const jobTitle = new Map(((jobRows as { id: string; title: string }[]) ?? []).map((j) => [j.id, j.title]));
  const eligible = ((elig as { id: string; stage: string; candidate_id: string; job_order_id: string }[]) ?? []).filter(
    (s) => !placedSet.has(s.id)
  );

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
      {query.status === "placed" && <div className="notice ok" role="status">Submission converted to a placement.</div>}
      {query.status === "placeerror" && <div className="notice err" role="alert">Could not place — maybe already placed.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change was rejected. Refresh and try again.</div>}
      {query.status === "splitadded" && <div className="notice ok" role="status">Fee split added.</div>}
      {query.status === "splitremoved" && <div className="notice ok" role="status">Fee split removed.</div>}
      {query.status === "splitover" && <div className="notice err" role="alert">That split would push the total over 100%.</div>}

      {eligible.length > 0 && (
        <section className="panel scroll">
          <h2 style={{ marginTop: 0 }}>Ready to place ({eligible.length})</h2>
          <table>
            <thead><tr><th>Candidate</th><th>Job</th><th>Stage</th><th>Start</th><th>Bill</th><th>Pay</th><th></th></tr></thead>
            <tbody>
              {eligible.map((s) => (
                <tr key={s.id}>
                  <td colSpan={7} style={{ padding: 0 }}>
                    <form className="form inline" action={placeSubmission} style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap", padding: "0.4rem 0" }}>
                      <input type="hidden" name="submission_id" value={s.id} />
                      <span style={{ minWidth: "9rem" }}>{candName.get(s.candidate_id) || "Candidate"}</span>
                      <span style={{ minWidth: "9rem", color: "var(--ws-muted)" }}>{jobTitle.get(s.job_order_id) || "Role"}</span>
                      <span className={`pill ${s.stage}`}>{s.stage}</span>
                      <input name="start_date" type="date" required aria-label="Start date" />
                      <input name="bill_rate" type="number" min={0} step="0.01" placeholder="Bill" aria-label="Bill rate" style={{ width: "5.5rem" }} />
                      <input name="pay_rate" type="number" min={0} step="0.01" placeholder="Pay" aria-label="Pay rate" style={{ width: "5.5rem" }} />
                      <SubmitButton pendingLabel="Placing…">Place</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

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
              <th>Fee split</th>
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
                    {(() => {
                      const splits = splitsByPlacement.get(id) ?? [];
                      const total = splits.reduce((s, x) => s + Number(x.pct || 0), 0);
                      return (
                        <details>
                          <summary style={{ cursor: "pointer" }}>{splits.length ? `${splits.length} · ${total}%` : "Add"}</summary>
                          <div style={{ marginTop: "0.4rem", fontSize: "0.85rem" }}>
                            {splits.map((s) => (
                              <form key={s.id} className="form inline" action={removeSplit} style={{ gap: "0.3rem", alignItems: "center" }}>
                                <span>{s.partner}{s.role ? ` (${s.role})` : ""} — {s.pct}%</span>
                                <input type="hidden" name="id" value={s.id} />
                                <Button type="submit" className="ghost" aria-label="Remove split">×</Button>
                              </form>
                            ))}
                            <form className="form inline" action={addSplit} style={{ gap: "0.3rem", marginTop: "0.3rem", flexWrap: "wrap" }}>
                              <input type="hidden" name="placement_id" value={id} />
                              <input name="partner" required maxLength={120} placeholder="Partner" aria-label="Partner" style={{ width: "7rem" }} />
                              <input name="role" maxLength={60} placeholder="Role" aria-label="Role" style={{ width: "5rem" }} />
                              <input name="pct" type="number" min={0} max={100} step="0.01" required placeholder="%" aria-label="Percent" style={{ width: "4rem" }} />
                              <Button type="submit" className="ghost">Add</Button>
                            </form>
                          </div>
                        </details>
                      );
                    })()}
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
