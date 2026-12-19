import Link from "next/link";
import { requireRole } from "@/lib/access";

export default async function Applications() {
  const { db, profile } = await requireRole(["user"]);
  const { data, error } = await db.from("job_applications")
    .select("job_id,job_title,status,feedback,created_at,note")
    .eq("applicant",profile.id).order("created_at",{ascending:false});
  return <>
    <div className="ws-head"><h1>My applications</h1><Link href="/jobs">Browse jobs</Link></div>
    {error ? <p role="alert">Applications unavailable. Please try again later.</p> :
      !data?.length ? <p>No applications yet.</p> : data.map(a=>
        <article className="panel" key={a.job_id} style={{overflowWrap:"anywhere"}}>
          <h2>{a.job_title}</h2>
          <p><strong>{a.status}</strong> &middot; Applied {new Date(a.created_at).toLocaleDateString("en-IN")}</p>
          {a.feedback && <p style={{whiteSpace:"pre-wrap"}}><strong>Recruiter update</strong><br/>{a.feedback}</p>}
          <details><summary>Your application</summary><p style={{whiteSpace:"pre-wrap"}}>{a.note}</p></details>
        </article>)}
  </>;
}
