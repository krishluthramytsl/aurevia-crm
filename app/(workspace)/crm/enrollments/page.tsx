import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { updateEnrollment } from "./actions";

const STATUSES = ["onboarding", "active", "completed", "closed"] as const;

export default async function Enrollments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const { data, error } = await db
    .from("enrollments")
    .select("id,title,status,next_action,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Could not load enrollments");

  return (
    <>
      <h1>Enrollments</h1>
      <p>
        {profile.role === "super_admin"
          ? "Every active engagement across the team."
          : "Engagements assigned to you."}
      </p>
      {status === "saved" && <div className="notice ok" role="status">Enrollment updated.</div>}
      {status === "error" && <div className="notice err" role="alert">The update was rejected.</div>}

      {data.length ? (
        data.map((e) => (
          <div className="panel" key={e.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
              <h2 style={{ margin: 0 }}>{e.title}</h2>
              <span className={`pill ${e.status}`}>{e.status}</span>
            </div>
            <form className="form" action={updateEnrollment} style={{ marginTop: "1rem" }}>
              <input type="hidden" name="id" value={e.id} />
              <label>
                Status
                <select name="status" defaultValue={e.status}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>
                Next action for the candidate
                <textarea name="next_action" rows={2} maxLength={1000} defaultValue={e.next_action || ""} />
              </label>
              <div><Button type="submit">Save</Button></div>
            </form>
          </div>
        ))
      ) : (
        <div className="panel"><p>No enrollments yet. Qualify a lead and enroll the candidate from the lead queue.</p></div>
      )}
    </>
  );
}
