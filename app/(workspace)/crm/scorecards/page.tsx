import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { submitScorecard } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Interview = { id: string; candidate_id: string; title: string; scheduled_at: string; status: string };
type Scorecard = { interview_id: string; rating: number; recommendation: string };

const RECS = ["strong_yes", "yes", "maybe", "no", "strong_no"];

export default async function Scorecards({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: cands }, { data: ivs }, { data: scs }] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db.from("interviews").select("id,candidate_id,title,scheduled_at,status").order("scheduled_at", { ascending: false }).limit(200),
    db.from("interview_scorecards").select("interview_id,rating,recommendation").limit(1000),
  ]);
  const nameOf = new Map(((cands as Candidate[]) ?? []).map((c) => [c.id, c.full_name || c.email]));
  const interviews = (ivs as Interview[]) ?? [];
  const cards = (scs as Scorecard[]) ?? [];
  const cardCount = new Map<string, { n: number; sum: number }>();
  for (const c of cards) {
    const e = cardCount.get(c.interview_id) ?? { n: 0, sum: 0 };
    e.n += 1; e.sum += c.rating;
    cardCount.set(c.interview_id, e);
  }

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Scorecards</h1>
          <p>Rate candidates after interviews. One scorecard per reviewer per interview.</p>
        </div>
      </div>
      {status === "saved" && <div className="notice ok" role="status">Scorecard saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save. Check the fields.</div>}

      {interviews.length ? (
        interviews.map((iv) => {
          const agg = cardCount.get(iv.id);
          return (
            <section className="panel" key={iv.id}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
                <strong>{nameOf.get(iv.candidate_id) || "Candidate"} — {iv.title}</strong>
                <span className="pill">{iv.status}</span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--ws-muted)" }}>
                {new Date(iv.scheduled_at).toLocaleString()}
                {agg ? ` · ${agg.n} scorecard(s), avg ${(agg.sum / agg.n).toFixed(1)}/5` : " · no scorecards yet"}
              </div>
              <form className="form" action={submitScorecard} style={{ marginTop: "0.6rem" }}>
                <input type="hidden" name="interview" value={iv.id} />
                <div className="form two">
                  <label>Rating (1–5)<input type="number" name="rating" min={1} max={5} required /></label>
                  <label>Recommendation
                    <select name="recommendation" defaultValue="maybe">
                      {RECS.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
                    </select>
                  </label>
                </div>
                <label>Strengths<textarea name="strengths" rows={2} maxLength={2000} /></label>
                <label>Concerns<textarea name="concerns" rows={2} maxLength={2000} /></label>
                <div><SubmitButton pendingLabel="Saving…">Save scorecard</SubmitButton></div>
              </form>
            </section>
          );
        })
      ) : (
        <div className="panel"><p>No interviews to score.</p></div>
      )}
    </>
  );
}
