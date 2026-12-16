import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { markAttendance } from "./actions";

const PAID_ALLOWANCE = 18;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const roleLabel = profile.role === "super_admin" ? "Super Admin" : "Admin";
  const firstName = (profile.full_name || "there").split(" ")[0];

  const dayStr = new Date().toISOString().slice(0, 10);
  const { data: todayAtt } = await db
    .from("attendance")
    .select("status")
    .eq("profile_id", profile.id)
    .eq("day", dayStr)
    .maybeSingle();
  const checkedIn = Boolean(todayAtt?.status);

  const { data: notices } = await db
    .from("notices")
    .select("id,title,body,pinned,created_at")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(6);

  const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
  const { data: paidLeaves } = await db
    .from("leave_requests")
    .select("days")
    .eq("profile_id", profile.id)
    .eq("leave_type", "paid")
    .eq("status", "approved")
    .gte("start_date", yearStart);
  const used = (paidLeaves ?? []).reduce((s, r) => s + (Number(r.days) || 0), 0);
  const remaining = Math.max(0, PAID_ALLOWANCE - used);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{greeting}, {firstName}</h1>
          <p>Here is your day at a glance.</p>
        </div>
        <span className="role-chip ws-rolechip">{roleLabel}</span>
      </div>

      {status === "marked" && <div className="notice ok" role="status">Attendance recorded for today.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not record attendance. The attendance table may not be set up yet.</div>}

      <div className="ws-split">
        <div className="panel">
          <h2>Attendance</h2>
          {checkedIn ? (
            <>
              <p>
                You are marked <span className={`pill ${todayAtt!.status === "wfh" ? "onboarding" : "active"}`}>{todayAtt!.status === "wfh" ? "working from home" : todayAtt!.status}</span> today.
              </p>
            </>
          ) : (
            <p>You are <strong>not checked in</strong> yet.</p>
          )}
          <div className="ws-btn-row">
            <form action={markAttendance}>
              <input type="hidden" name="status" value="present" />
              <Button type="submit">Check In</Button>
            </form>
            <form action={markAttendance}>
              <input type="hidden" name="status" value="wfh" />
              <Button type="submit" className="ghost">WFH</Button>
            </form>
          </div>
        </div>

        <div className="panel ws-stat-panel">
          <h2>Paid Leaves Remaining</h2>
          <div className="ws-bigstat">{remaining}</div>
          <p>{used} of {PAID_ALLOWANCE} days used this year.</p>
        </div>
      </div>

      <div className="panel">
        <h2>Notice Board</h2>
        {notices && notices.length ? (
          <ul className="ws-notices">
            {notices.map((n) => (
              <li key={n.id} className="notice-item">
                <div className="notice-top">
                  <strong>{n.title}</strong>
                  {n.pinned && <span className="pill new">pinned</span>}
                </div>
                {n.body && <p>{n.body}</p>}
                <span className="notice-date">{new Date(n.created_at as string).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No notices posted yet. Company announcements will appear here.</p>
        )}
      </div>
    </>
  );
}
