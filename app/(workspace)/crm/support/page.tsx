import Link from "next/link";
import { requireRole } from "@/lib/access";

type Ticket = { id: string; subject: string; status: string; category: string; priority: string; updated_at: string; created_at: string };

const FILTERS = ["open", "pending", "resolved", "closed", "all"] as const;

// SLA resolution target in hours by priority. Open/pending tickets past target are overdue.
const SLA_HOURS: Record<string, number> = { urgent: 24, high: 48, normal: 72, low: 168 };

function ageHours(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3600000;
}
function fmtAge(h: number): string {
  return h < 24 ? `${Math.floor(h)}h` : `${Math.floor(h / 24)}d`;
}

export default async function SupportInbox({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const filter = status && FILTERS.includes(status as never) ? status : "open";

  let query = db
    .from("support_tickets")
    .select("id,subject,status,category,priority,updated_at,created_at")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (filter !== "all") query = query.eq("status", filter);
  const { data } = await query;
  const tickets = (data as Ticket[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Support</h1>
          <p>Work the ticket queue. Internal notes stay hidden from the requester.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
        {FILTERS.map((f) => (
          <Link key={f} href={`/crm/support?status=${f}`} className={`pill ${f === filter ? "active" : ""}`}>
            {f}
          </Link>
        ))}
      </div>

      <div className="panel scroll">
        {tickets.length ? (
          <table>
            <thead><tr><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Age</th><th>SLA</th></tr></thead>
            <tbody>
              {tickets.map((t) => {
                const h = ageHours(t.created_at);
                const target = SLA_HOURS[t.priority] ?? 72;
                const openState = t.status === "open" || t.status === "pending";
                const overdue = openState && h > target;
                return (
                <tr key={t.id}>
                  <td><Link href={`/crm/support/${t.id}`}>{t.subject}</Link></td>
                  <td>{t.category}</td>
                  <td>{t.priority}</td>
                  <td><span className={`pill ${t.status}`}>{t.status}</span></td>
                  <td>{fmtAge(h)}</td>
                  <td>{!openState ? "—" : overdue ? <span className="pill" style={{ background: "var(--danger,#c0392b)", color: "#fff" }}>Overdue</span> : <span className="pill active">{Math.max(0, Math.floor(target - h))}h left</span>}</td>
                </tr>
              );
              })}
            </tbody>
          </table>
        ) : (
          <p>No tickets in this view.</p>
        )}
      </div>
    </>
  );
}
