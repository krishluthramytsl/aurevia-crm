import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/access";
import { Send, Target, Clock, Award, AlertCircle } from "@/components/crm/icons";
import { NewSubmissionModal } from "@/components/crm/pipeline/new-submission-modal";
import { tally, money } from "../shared";
import { advanceStage } from "./actions";

const STAGES = ["submitted", "screening", "interview", "offer", "placed", "rejected"] as const;
type Stage = (typeof STAGES)[number];

const STAGE_LABEL: Record<Stage, string> = {
  submitted: "Submitted",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  placed: "Placed",
  rejected: "Rejected",
};

// The next stage a card can advance to from each column (null = terminal).
const NEXT: Record<Stage, Stage | null> = {
  submitted: "screening",
  screening: "interview",
  interview: "offer",
  offer: "placed",
  placed: null,
  rejected: null,
};

// Supabase embedded to-one resources may arrive as an object or a 1-element array.
function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

export default async function Submissions({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const [active, interview, offers, placed, rejected] = await Promise.all([
    tally(db.from("submissions").select("*", { count: "exact", head: true }).not("stage", "in", "(placed,rejected)")),
    tally(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "interview")),
    tally(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "offer")),
    tally(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "placed")),
    tally(db.from("submissions").select("*", { count: "exact", head: true }).eq("stage", "rejected")),
  ]);

  const { data, error } = await db
    .from("submissions")
    .select(
      "id,stage,rate,created_at,candidate:candidates(name),job:job_orders(title,client:clients(name))"
    )
    .order("created_at", { ascending: false })
    .limit(400);
  const rows = error ? [] : data ?? [];

  // Candidate + open job options for the New Submission form (degrade to empty).
  const [candRes, jobRes] = await Promise.all([
    db.from("candidates").select("id,name").order("created_at", { ascending: false }).limit(300),
    db.from("job_orders").select("id,title").eq("status", "open").order("created_at", { ascending: false }).limit(300),
  ]);
  const candidates = (candRes.error ? [] : candRes.data ?? []).map((c) => ({
    id: c.id as string,
    label: (c.name as string) || "Unnamed candidate",
  }));
  const jobs = (jobRes.error ? [] : jobRes.data ?? []).map((j) => ({
    id: j.id as string,
    label: (j.title as string) || "Untitled job",
  }));

  const byStage: Record<Stage, typeof rows> = {
    submitted: [],
    screening: [],
    interview: [],
    offer: [],
    placed: [],
    rejected: [],
  };
  for (const r of rows) {
    const s = (r.stage as Stage) ?? "submitted";
    if (byStage[s]) byStage[s].push(r);
  }

  const cards = [
    { l: "Active Submissions", v: active, Icon: Send },
    { l: "In Interview", v: interview, Icon: Target },
    { l: "Offers", v: offers, Icon: Clock },
    { l: "Placed", v: placed, Icon: Award },
    { l: "Rejected", v: rejected, Icon: AlertCircle },
  ];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Submissions</h1>
          <p>Track every candidate submitted to a job order as it moves through the hiring pipeline.</p>
        </div>
        <NewSubmissionModal candidates={candidates} jobs={jobs} />
      </div>

      {query.status === "created" && <div className="notice ok" role="status">Submission created.</div>}
      {query.status === "moved" && <div className="notice ok" role="status">Submission stage updated.</div>}
      {query.status === "dupe" && <div className="notice err" role="alert">That candidate is already submitted to this job order.</div>}
      {query.status === "consent" && <div className="notice err" role="alert">Confirm you have the candidate&apos;s permission to represent them.</div>}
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

      <div className="kanban">
        {STAGES.map((stage) => {
          const list = byStage[stage];
          const next = NEXT[stage];
          return (
            <div className="kanban-col" key={stage}>
              <div className="kanban-head">
                <span>{STAGE_LABEL[stage]}</span>
                <span className="kanban-count">{list.length}</span>
              </div>
              {list.map((r) => {
                const cand = one<{ name?: string }>(r.candidate);
                const job = one<{ title?: string; client?: unknown }>(r.job);
                const client = one<{ name?: string }>(job?.client as never);
                return (
                  <div className="kanban-card" key={r.id as string}>
                    <strong>{cand?.name || "Unknown candidate"}</strong>
                    <div style={{ color: "var(--ws-muted)", fontSize: "0.8rem", marginTop: "0.2rem" }}>
                      {job?.title || "—"}
                    </div>
                    <div style={{ color: "var(--ws-muted)", fontSize: "0.78rem" }}>
                      {client?.name || "—"}
                      {r.rate != null ? ` · ${money(Number(r.rate))}` : ""}
                    </div>
                    <a href={"/crm/submissions/history?id=" + r.id}>Stage history</a>
                    {stage !== "placed" && stage !== "rejected" && (
                      <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.55rem", flexWrap: "wrap" }}>
                        {next && (
                          <form action={advanceStage}>
                            <input type="hidden" name="id" value={r.id as string} />
                            <input type="hidden" name="stage" value={next} />
                            <Button type="submit">Move to {STAGE_LABEL[next]}</Button>
                          </form>
                        )}
                        <form action={advanceStage}>
                          <input type="hidden" name="id" value={r.id as string} />
                          <input type="hidden" name="stage" value="rejected" />
                          <Button type="submit" className="ghost">Reject</Button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
              {!list.length && (
                <p style={{ color: "var(--ws-muted)", fontSize: "0.8rem", margin: 0 }}>No submissions.</p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
