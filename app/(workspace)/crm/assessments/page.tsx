import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createAssessment } from "./actions";

type Assessment = {
  id: string;
  title: string;
  skill: string;
  pass_score: number;
  active: boolean;
  assessment_attempts: { count: number }[];
  created_at: string;
};


export default async function Assessments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const { data: rows, error } = await db.from("assessments")
    .select("id,title,skill,pass_score,active,created_at,assessment_attempts(count)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    return <div className="notice err" role="alert">Assessments could not be loaded. Check database setup and access.</div>;
  }
  const assessments = (rows as Assessment[]) ?? [];

  return (
    <>
      <h1>Assessments</h1>
      <p>Create prompts for candidates to assess their own skills. A passing self-reported score earns a self-reported badge.</p>
      {status === "created" && <div className="notice ok" role="status">Assessment created.</div>}
      {status === "error" && <div className="notice err" role="alert">The assessment was rejected. Check the fields.</div>}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Create an assessment</h2>
        <form className="form" action={createAssessment}>
          <div className="form two">
            <label>Title<input name="title" required maxLength={200} placeholder="Java Fundamentals" /></label>
            <label>Skill<input name="skill" required maxLength={120} placeholder="Java" /></label>
            <label>Pass score (%)<input name="pass_score" type="number" min={0} max={100} required defaultValue={60} /></label>
          </div>
          <label>Questions (one per line)<textarea name="questions" maxLength={12000} rows={4} placeholder={"What is a JVM?\nExplain garbage collection."} /></label>
          <div><SubmitButton pendingLabel="Creating…">Create assessment</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Assessments</h2>
        {assessments.length ? (
          <table>
            <thead><tr><th>Title</th><th>Skill</th><th>Pass</th><th>Attempts</th><th>Status</th></tr></thead>
            <tbody>
              {assessments.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.skill}</td>
                  <td>{a.pass_score}%</td>
                  <td>{a.assessment_attempts[0]?.count ?? 0}</td>
                  <td><span className={`pill ${a.active ? "active" : "inactive"}`}>{a.active ? "active" : "inactive"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No assessments yet.</p>
        )}
      </div>
    </>
  );
}
