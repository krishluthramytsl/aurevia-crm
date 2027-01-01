import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { refreshDailyStats } from "./actions";

export const metadata = { title: "Daily stats" };

type Row = {
  d: string; open_jobs: number; applications: number; placements: number;
  new_leads: number; quick_applies: number; refreshed_at: string;
};

export default async function DailyStats({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, q] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("daily_stats")
    .select("d,open_jobs,applications,placements,new_leads,quick_applies,refreshed_at")
    .order("d", { ascending: false })
    .limit(30);
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Daily stats</h1>
          <p>Summary counts per day. A nightly job will refresh these automatically; refresh now to capture today.</p>
        </div>
        <form action={refreshDailyStats}><Button type="submit">Refresh today</Button></form>
      </div>
      {q.status === "refreshed" && <div className="notice ok" role="status">Today's stats refreshed.</div>}
      {q.status === "error" && <div className="notice err" role="alert">Could not refresh.</div>}
      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Date</th><th>Open jobs</th><th>Applications</th><th>Placements</th><th>New leads</th><th>Quick applies</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.d}>
                  <td>{r.d}</td>
                  <td>{r.open_jobs}</td>
                  <td>{r.applications}</td>
                  <td>{r.placements}</td>
                  <td>{r.new_leads}</td>
                  <td>{r.quick_applies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No stats captured yet. Click “Refresh today”.</p>
        )}
      </section>
    </>
  );
}
