import Link from "next/link";
import { requireRole } from "@/lib/access";

export const metadata = { title: "Applicants" };

const PILL: Record<string, string> = { Received: "new", Reviewing: "contacted", Shortlisted: "qualified", Declined: "closed", Withdrawn: "no" };

export default async function Applicants() {
  const { db } = await requireRole(["employer"]);
  // RLS scopes these to the employer's own jobs.
  const { data } = await db
    .from("job_applications")
    .select("job_id,applicant_name,job_title,status,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = data ?? [];
  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Applicants</h1>
          <p>Everyone who applied to your published roles.</p>
        </div>
        <Link className="text-link" href="/employer">← Dashboard</Link>
      </div>
      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Applicant</th><th>Role</th><th>Status</th><th>Applied</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{(r.applicant_name as string) || "—"}</td>
                  <td>{(r.job_title as string) || "—"}</td>
                  <td><span className={`pill ${PILL[r.status as string] || "new"}`}>{r.status as string}</span></td>
                  <td>{r.created_at ? new Date(r.created_at as string).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No applicants yet. They appear here once your roles are published and candidates apply.</p>
        )}
      </section>
    </>
  );
}
