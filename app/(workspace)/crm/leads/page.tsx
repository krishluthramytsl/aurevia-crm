import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { CreateLeadModal } from "@/components/crm/create-lead-modal";
import { tally } from "../shared";
import { claimLead, convertLead, enrollLead, updateLead } from "./actions";

const STATUSES = ["new", "contacted", "qualified", "closed"] as const;
const PAGE = 20;
const TABS = ["all", "new", "assigned"] as const;

export default async function Leads({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; tab?: string; q?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const tab = (TABS as readonly string[]).includes(query.tab ?? "") ? query.tab! : "all";
  const search = (query.q ?? "").trim();
  const current = Math.max(1, Math.min(1000, Number.parseInt(query.page || "1", 10) || 1));
  const start = (current - 1) * PAGE;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayIso = startOfDay.toISOString();

  const [assigned, inProgress, qualified, total, activitiesToday, mine] = await Promise.all([
    tally(db.from("leads").select("*", { count: "exact", head: true }).not("assigned_to", "is", null)),
    tally(db.from("leads").select("*", { count: "exact", head: true }).eq("status", "contacted")),
    tally(db.from("leads").select("*", { count: "exact", head: true }).eq("status", "qualified")),
    tally(db.from("leads").select("*", { count: "exact", head: true })),
    tally(db.from("leads").select("*", { count: "exact", head: true }).gte("created_at", todayIso)),
    tally(db.from("leads").select("*", { count: "exact", head: true }).not("assigned_to", "is", null)),
  ]);
  const convRate = total ? Math.round((qualified / total) * 100) : 0;

  let q = db
    .from("leads")
    .select("id,name,email,status,service,domain,visa_status,lead_quality,lead_source,assigned_to,created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + PAGE);
  if (tab === "new") q = q.eq("status", "new");
  if (tab === "assigned") q = q.not("assigned_to", "is", null);
  if (search) q = q.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
  const { data, error } = await q;
  const rows = (error ? [] : data ?? []).slice(0, PAGE);

  const cards = [
    { l: "Activities Today", v: activitiesToday },
    { l: "Unique Worked Today", v: mine },
    { l: "Assigned", v: assigned },
    { l: "In Progress", v: inProgress },
    { l: "Conversion Rate", v: `${convRate}%` },
  ];

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { tab, q: search, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/crm/leads?${s}` : "/crm/leads";
  };

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Lead Management</h1>
          <p>Work the inbound queue — claim leads, move them through the pipeline, and enroll the qualified ones.</p>
        </div>
        <CreateLeadModal />
      </div>

      {query.status === "lead-created" && <div className="notice ok" role="status">Lead created and added to the queue.</div>}
      {query.status === "lead-error" && <div className="notice err" role="alert">Could not create the lead. Check the fields and try again.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change was rejected. Refresh and try again.</div>}
      {query.status === "enrolled" && <div className="notice ok" role="status">Enrollment created — it now shows in the candidate portal.</div>}
      {query.status === "enrollment-error" && <div className="notice err" role="alert">Enrollment needs a selected service and a verified candidate account at the lead email.</div>}

      <div className="metric-grid">
        {cards.map((c) => (
          <div className="metric" key={c.l}>
            <div className="label">{c.l}</div>
            <div className="value">{c.v}</div>
          </div>
        ))}
      </div>

      <div className="ws-toolbar">
        <div className="seg">
          {TABS.map((t) => (
            <Link key={t} href={qs({ tab: t, page: "" })} className={tab === t ? "active" : ""}>
              {t === "all" ? "All" : t === "new" ? "New" : "Assigned"}
            </Link>
          ))}
        </div>
        <form className="ws-search-form" action="/crm/leads" method="get">
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={search} placeholder="Search name or email…" aria-label="Search leads" />
          <Button type="submit" className="ghost">Search</Button>
        </form>
      </div>

      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Domain</th>
              <th>Quality</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.email}</td>
                <td>{row.domain || "—"}</td>
                <td>{row.lead_quality || "—"}</td>
                <td><span className={`pill ${row.status}`}>{row.status}</span></td>
                <td>
                  {row.assigned_to ? (
                    <form className="form inline" action={updateLead}>
                      <input type="hidden" name="id" value={row.id} />
                      <select name="status" defaultValue={row.status} aria-label="Status">
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
                      {row.status === "qualified" && <SubmitButton formAction={enrollLead} pendingLabel="…">Enroll</SubmitButton>}
                      <SubmitButton formAction={convertLead} className="ghost" pendingLabel="…">To client</SubmitButton>
                    </form>
                  ) : (
                    <form action={claimLead}>
                      <input type="hidden" name="id" value={row.id} />
                      <SubmitButton pendingLabel="…">Assign to me</SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No leads to display{search ? ` for “${search}”` : ""}.</p>}
      </div>

      <nav style={{ display: "flex", gap: "1.5rem", marginTop: "1.2rem" }} aria-label="Lead pages">
        {current > 1 && <Link className="text-link" href={qs({ page: String(current - 1) })}>← Previous</Link>}
        {data && data.length > PAGE && current < 1000 && <Link className="text-link" href={qs({ page: String(current + 1) })}>Next →</Link>}
      </nav>
    </>
  );
}
