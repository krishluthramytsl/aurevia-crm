import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { submitAssessment } from "./actions";

type Assessment = { id: string; title: string; skill: string; questions: { prompt: string }[]; pass_score: number };
type Attempt = { assessment_id: string; score: number | null; passed: boolean | null };
type Badge = { skill: string; level: string; created_at: string };

export default async function MyAssessments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const [{ data: aRows, error: aRowsError }, { data: attRows, error: attRowsError }, { data: bRows, error: bRowsError }] = await Promise.all([
    db
      .from("assessments")
      .select("id,title,skill,pass_score,questions")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(100),
    db.from("assessment_attempts").select("assessment_id,score,passed").order("score", { ascending: false }).limit(500),
    db.from("skill_badges").select("skill,level,created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  if (aRowsError || attRowsError || bRowsError) {
    return <div className="notice err" role="alert">Records could not be loaded. Retry or ask an administrator to check database setup and access.</div>;
  }
  const assessments = (aRows as Assessment[]) ?? [];
  const attempts = (attRows as Attempt[]) ?? [];
  const badges = (bRows as Badge[]) ?? [];
  const bestOf = new Map<string, Attempt>();
  for (const a of attempts) {
    const prev = bestOf.get(a.assessment_id);
    if (!prev || (a.score ?? 0) > (prev.score ?? 0)) bestOf.set(a.assessment_id, a);
  }

  return (
    <>
      <h1>Assessments</h1>
      <p>Review the prompts and rate your own skills. Scores meeting the pass mark earn a self-reported badge. These badges do not certify proficiency.</p>
      {status === "submitted" && <div className="notice ok" role="status">Attempt recorded.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not record your attempt. Try again.</div>}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Your skill badges</h2>
        {badges.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {badges.map((b) => (
              <span key={b.skill} className="pill active">{b.skill} · {b.level.replaceAll("_", " ")}</span>
            ))}
          </div>
        ) : (
          <p>No badges yet. Pass an assessment to earn one.</p>
        )}
      </div>

      {assessments.length ? (
        assessments.map((a) => {
          const best = bestOf.get(a.id);
          return (
            <section className="panel" key={a.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                <h2 style={{ margin: 0 }}>{a.title}</h2>
                <span className="pill">{a.skill}</span>
              </div>
              <p style={{ marginTop: "0.6rem" }}>Pass mark: {a.pass_score}%.</p>
              {!!a.questions.length && <ol>{a.questions.map((q, i) => <li key={i}>{q.prompt}</li>)}</ol>}
              {best && (
                <div className={`notice ${best.passed ? "ok" : ""}`} role="status" style={{ marginBottom: "0.6rem" }}>
                  Your best score: {best.score ?? 0}% — {best.passed ? "passed" : "not yet passed"}.
                </div>
              )}
              <form action={submitAssessment} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end", flexWrap: "wrap" }}>
                <input type="hidden" name="assessment" value={a.id} />
                <label>Self-reported score (%)<input name="score" type="number" min={0} max={100} required /></label>
                <SubmitButton pendingLabel="Submitting…">Submit attempt</SubmitButton>
              </form>
            </section>
          );
        })
      ) : (
        <div className="panel"><p>No active assessments right now.</p></div>
      )}
    </>
  );
}
