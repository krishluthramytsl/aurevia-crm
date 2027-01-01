import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { dismissNudge } from "./actions";

type Nudge = { key: string; level: "warn" | "info"; text: string; byRecruiter?: { name: string; n: number }[] };

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export default async function Insights({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const soon = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  async function count(q: PromiseLike<{ count: number | null }>): Promise<number> {
    try {
      const { count: c } = await q;
      return c ?? 0;
    } catch {
      return 0;
    }
  }

  const [staleRows, stuckRows, idleRows, endingSoon, prospects, staff, dismissed] = await Promise.all([
    db.from("job_orders").select("owner").eq("status", "open").lt("created_at", daysAgoIso(30)).limit(5000),
    db.from("submissions").select("submitted_by").eq("stage", "screening").lt("created_at", daysAgoIso(14)).limit(5000),
    db.from("submissions").select("submitted_by").eq("stage", "interview").lt("created_at", daysAgoIso(10)).limit(5000),
    count(db.from("placements").select("*", { count: "exact", head: true }).eq("status", "active").not("end_date", "is", null).lte("end_date", soon)),
    count(db.from("clients").select("*", { count: "exact", head: true }).eq("status", "prospect")),
    db.from("profiles").select("id,full_name").limit(5000),
    db.from("insight_dismissals").select("nudge_key").gte("created_at", daysAgoIso(7)).limit(1000),
  ]);

  const nameOf = new Map(((staff.data as { id: string; full_name: string | null }[]) ?? []).map((s) => [s.id, s.full_name]));
  const hidden = new Set(((dismissed.data as { nudge_key: string }[]) ?? []).map((d) => d.nudge_key));

  function breakdown(rows: { owner?: string | null; submitted_by?: string | null }[]): { name: string; n: number }[] {
    const m = new Map<string, number>();
    for (const r of rows) {
      const id = r.owner ?? r.submitted_by ?? null;
      const name = id ? nameOf.get(id) || "Unknown" : "Unassigned";
      m.set(name, (m.get(name) ?? 0) + 1);
    }
    return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
  }

  const stale = (staleRows.data as { owner: string | null }[]) ?? [];
  const stuck = (stuckRows.data as { submitted_by: string | null }[]) ?? [];
  const idle = (idleRows.data as { submitted_by: string | null }[]) ?? [];

  const nudges: Nudge[] = [];
  if (stale.length) nudges.push({ key: "stale_jobs", level: "warn", text: `${stale.length} open job order(s) are older than 30 days — review or close them.`, byRecruiter: breakdown(stale) });
  if (stuck.length) nudges.push({ key: "stuck_subs", level: "warn", text: `${stuck.length} submission(s) stuck in screening for 14+ days — chase or advance.`, byRecruiter: breakdown(stuck) });
  if (idle.length) nudges.push({ key: "idle_interview", level: "warn", text: `${idle.length} candidate(s) sat at interview stage for 10+ days — collect feedback.`, byRecruiter: breakdown(idle) });
  if (endingSoon > 0) nudges.push({ key: "ending_soon", level: "info", text: `${endingSoon} active placement(s) end within 14 days — plan renewal or redeployment.` });
  if (prospects > 0) nudges.push({ key: "prospects", level: "info", text: `${prospects} prospect client(s) with no active status — follow up to convert.` });

  const visible = nudges.filter((n) => !hidden.has(n.key));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Insights</h1>
          <p>Rule-based nudges from your live pipeline. Act on the warnings first. Dismiss hides a nudge for you for 7 days.</p>
        </div>
      </div>
      {status === "dismissed" && <div className="notice ok" role="status">Nudge dismissed for 7 days.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      {visible.length ? (
        visible.map((n) => (
          <div key={n.key} className={`notice ${n.level === "warn" ? "err" : ""}`} role={n.level === "warn" ? "alert" : "note"}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.6rem", alignItems: "flex-start" }}>
              <span>{n.text}</span>
              <form action={dismissNudge}>
                <input type="hidden" name="key" value={n.key} />
                <Button type="submit" className="ghost">Dismiss</Button>
              </form>
            </div>
            {n.byRecruiter && n.byRecruiter.length > 0 && (
              <p style={{ margin: "0.4rem 0 0", fontSize: "0.85rem" }}>
                By recruiter: {n.byRecruiter.map((r) => `${r.name} (${r.n})`).join(", ")}
              </p>
            )}
          </div>
        ))
      ) : (
        <div className="notice ok" role="status">All clear — no nudges right now.</div>
      )}
    </>
  );
}
