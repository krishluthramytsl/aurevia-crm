import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { submitConcern } from "./actions";

const PILL: Record<string, string> = { open: "new", in_progress: "contacted", resolved: "qualified" };

export default async function MyConcerns({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const { data } = await db
    .from("concerns")
    .select("id,subject,category,description,status,created_at")
    .eq("profile_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = data ?? [];

  return (
    <>
      <h1>My Concerns</h1>
      <p>Raise a concern with HR or management and track where it stands.</p>

      {status === "raised" && <div className="notice ok" role="status">Concern submitted. HR will follow up.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit. The concerns table may not be set up yet.</div>}

      <div className="panel">
        <h2>Raise a concern</h2>
        <form className="form" action={submitConcern}>
          <div className="form two">
            <label>
              Subject
              <input name="subject" required maxLength={200} />
            </label>
            <label>
              Category
              <select name="category" defaultValue="">
                <option value="">Select…</option>
                <option>Payroll</option>
                <option>Workplace</option>
                <option>IT / Equipment</option>
                <option>Scheduling</option>
                <option>Other</option>
              </select>
            </label>
          </div>
          <label>
            Description
            <textarea name="description" rows={4} maxLength={4000} />
          </label>
          <div><Button type="submit">Submit Concern</Button></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>My submitted concerns</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Subject</th><th>Category</th><th>Status</th><th>Raised</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.subject}</td>
                  <td>{r.category || "—"}</td>
                  <td><span className={`pill ${PILL[r.status] || "new"}`}>{String(r.status).replace("_", " ")}</span></td>
                  <td>{new Date(r.created_at as string).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>You have not raised any concerns yet.</p>
        )}
      </div>
    </>
  );
}
