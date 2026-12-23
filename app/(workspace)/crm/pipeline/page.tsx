import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { moveStage } from "./actions";

type Sub = { id: string; job_order_id: string; candidate_id: string; stage: string };
type Cand = { id: string; name: string };
type Job = { id: string; title: string };

const STAGES = ["submitted", "screening", "interview", "offer", "placed", "rejected"];
const NEXT: Record<string, string | null> = {
  submitted: "screening",
  screening: "interview",
  interview: "offer",
  offer: "placed",
  placed: null,
  rejected: null,
};

export default async function Pipeline({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: subs }, { data: cands }, { data: jobs }] = await Promise.all([
    db.from("submissions").select("id,job_order_id,candidate_id,stage").order("created_at", { ascending: false }).limit(5000),
    db.from("candidates").select("id,name").limit(100000),
    db.from("job_orders").select("id,title").limit(100000),
  ]);
  const rows = (subs as Sub[]) ?? [];
  const candName = new Map(((cands as Cand[]) ?? []).map((c) => [c.id, c.name]));
  const jobTitle = new Map(((jobs as Job[]) ?? []).map((j) => [j.id, j.title]));

  const byStage = new Map<string, Sub[]>();
  for (const s of STAGES) byStage.set(s, []);
  for (const s of rows) (byStage.get(s.stage) ?? byStage.set(s.stage, []).get(s.stage)!).push(s);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Pipeline</h1>
          <p>{rows.length} submissions across stages. Advance with the buttons.</p>
        </div>
      </div>
      {status === "moved" && <div className="notice ok" role="status">Stage updated.</div>}
      {status === "needreason" && <div className="notice err" role="alert">A rejection needs a reason — type one in the box before rejecting.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not move.</div>}

      <div className="notice" role="note">
        Match and screening scores are advisory. A human makes every decision; rejections require a reason.
      </div>

      <div className="kanban" style={{ display: "flex", gap: "0.75rem", overflowX: "auto", alignItems: "flex-start" }}>
        {STAGES.map((stage) => {
          const items = byStage.get(stage) ?? [];
          return (
            <div className="kanban-col" key={stage} style={{ flex: "0 0 220px", minWidth: 220 }}>
              <h2 style={{ fontSize: "0.9rem", textTransform: "capitalize" }}>{stage} <span style={{ color: "var(--ws-muted)" }}>({items.length})</span></h2>
              {items.map((s) => {
                const next = NEXT[stage];
                return (
                  <div className="panel" key={s.id} style={{ padding: "0.6rem", marginBottom: "0.5rem" }}>
                    <strong style={{ fontSize: "0.85rem" }}>{candName.get(s.candidate_id) || "Candidate"}</strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>{jobTitle.get(s.job_order_id) || "Role"}</div>
                    <div style={{ display: "flex", gap: "0.3rem", marginTop: "0.4rem", flexWrap: "wrap" }}>
                      {next && (
                        <form action={moveStage}>
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="stage" value={next} />
                          <SubmitButton pendingLabel="…">→ {next}</SubmitButton>
                        </form>
                      )}
                      {stage !== "rejected" && stage !== "placed" && (
                        <form action={moveStage} style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="stage" value="rejected" />
                          <input name="reason" required maxLength={500} placeholder="Reason" aria-label="Rejection reason" style={{ width: "7rem", fontSize: "0.75rem" }} />
                          <SubmitButton pendingLabel="…">Reject</SubmitButton>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
              {!items.length && <p style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>Empty</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}
