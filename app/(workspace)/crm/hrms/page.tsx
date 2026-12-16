import Link from "next/link";
import { requireRole } from "@/lib/access";
import { tally } from "../shared";

type Metrics = { users_total: number; users_active: number };
const TABS = ["dashboard", "attendance", "leaves"] as const;

export default async function Hrms({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ db }, { tab }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const active = (TABS as readonly string[]).includes(tab ?? "") ? tab! : "dashboard";

  const today = new Date().toISOString().slice(0, 10);
  const { data: rpc } = await db.rpc("crm_metrics");
  const m = (rpc as (Metrics & Record<string, number>) | null) || { users_total: 0, users_active: 0 };

  const [present, onLeaveAtt, pending] = await Promise.all([
    tally(db.from("attendance").select("*", { count: "exact", head: true }).eq("day", today).in("status", ["present", "wfh"])),
    tally(db.from("attendance").select("*", { count: "exact", head: true }).eq("day", today).eq("status", "leave")),
    tally(db.from("leave_requests").select("*", { count: "exact", head: true }).eq("status", "pending")),
  ]);
  const onLeaveApproved = await tally(
    db.from("leave_requests").select("*", { count: "exact", head: true })
      .eq("status", "approved").lte("start_date", today).gte("end_date", today),
  );
  const onLeave = onLeaveAtt + onLeaveApproved;
  const absent = Math.max(0, (m.users_active || 0) - present - onLeave);

  const cards = [
    { l: "Total Employees", v: m.users_total || 0 },
    { l: "Present Today", v: present },
    { l: "Absent Today", v: absent },
    { l: "On Leave Today", v: onLeave },
    { l: "Pending Approvals", v: pending },
    { l: "On Probation", v: 0 },
  ];

  const { data: attRows } = await db
    .from("attendance")
    .select("id,profile_id,day,status,marked_at")
    .order("marked_at", { ascending: false })
    .limit(20);
  const { data: leaveRows } = await db
    .from("leave_requests")
    .select("id,leave_type,start_date,end_date,days,status")
    .order("start_date", { ascending: false })
    .limit(20);

  const leavePill: Record<string, string> = { pending: "contacted", approved: "qualified", rejected: "no" };
  const attPill: Record<string, string> = { present: "active", wfh: "onboarding", leave: "contacted", absent: "no" };

  return (
    <>
      <h1>HRMS</h1>
      <p>People operations — attendance, leave and headcount at a glance.</p>

      <div className="seg">
        {TABS.map((t) => (
          <Link key={t} href={`/crm/hrms?tab=${t}`} className={active === t ? "active" : ""}>
            {t[0].toUpperCase() + t.slice(1)}
          </Link>
        ))}
      </div>

      {active === "dashboard" && (
        <div className="metric-grid">
          {cards.map((c) => (
            <div className="metric" key={c.l}>
              <div className="label">{c.l}</div>
              <div className="value">{c.v}</div>
            </div>
          ))}
        </div>
      )}

      {active === "attendance" && (
        <div className="panel scroll">
          <h2>Attendance — recent</h2>
          {attRows && attRows.length ? (
            <table>
              <thead><tr><th>Employee</th><th>Day</th><th>Status</th><th>Marked</th></tr></thead>
              <tbody>
                {attRows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>{String(r.profile_id).slice(0, 8)}…</td>
                    <td>{new Date(r.day as string).toLocaleDateString()}</td>
                    <td><span className={`pill ${attPill[r.status] || "new"}`}>{r.status}</span></td>
                    <td>{new Date(r.marked_at as string).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No attendance recorded yet. Employees check in from the Home page.</p>
          )}
        </div>
      )}

      {active === "leaves" && (
        <div className="panel scroll">
          <h2>Leave requests</h2>
          {leaveRows && leaveRows.length ? (
            <table>
              <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th></tr></thead>
              <tbody>
                {leaveRows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ textTransform: "capitalize" }}>{r.leave_type}</td>
                    <td>{new Date(r.start_date as string).toLocaleDateString()}</td>
                    <td>{new Date(r.end_date as string).toLocaleDateString()}</td>
                    <td>{r.days}</td>
                    <td><span className={`pill ${leavePill[r.status] || "new"}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No leave requests yet.</p>
          )}
        </div>
      )}
    </>
  );
}
