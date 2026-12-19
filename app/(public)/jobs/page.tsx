import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { optionalProfile, requireRole } from "@/lib/access";
import { database } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Open positions" };

async function apply(form: FormData) {
  "use server";
  const { db } = await requireRole(["user"]);
  const { error } = await db.rpc("apply_for_job", { p_job: form.get("job"), p_note: form.get("note") });
  revalidatePath("/jobs");
  redirect("/jobs?result=" + (error ? error.code === "23505" ? "duplicate" : "error" : "sent"));
}

type Job = { id:string; title:string; location:string|null; employment_type:string; openings:number; summary:string };
export default async function Jobs({searchParams}:{searchParams:Promise<{q?:string;result?:string}>}) {
  const [db, profile, params] = await Promise.all([database(), optionalProfile(), searchParams]);
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  let query = db.rpc("list_open_jobs");
  if (q) query = query.ilike("title", "%" + q.replace(/[\\%_*]/g,"\\$&") + "%");
  const [jobs, own] = await Promise.all([query, profile?.role==="user"
    ? db.from("job_applications").select("job_id").eq("applicant",profile.id)
    : Promise.resolve({data:[],error:null})]);
  const applied = new Set(own.data?.map(row=>row.job_id));
  return <main className="wrap section" style={{paddingTop:"10rem"}}>
    <h1>Open positions</h1>
    <form className="sourcing" method="get"><label>Job title<input name="q" defaultValue={q} maxLength={100}/></label>
      <Button>Search</Button><Link href="/jobs">Clear</Link><Link href="/companies">Explore companies</Link></form>
    {params.result && <p role="status" className="notice">{params.result==="sent"?"Application received.":params.result==="duplicate"?"You already applied.":"Could not apply. Check that the position is still open."}</p>}
    {jobs.error || own.error ? <p role="alert">Open positions are temporarily unavailable.</p> :
      !jobs.data?.length ? <p>{q?"No matching positions.":"No published openings right now."}</p> :
      (jobs.data as Job[]).map(job=><article key={job.id} style={{borderTop:"1px solid #ccd5e0",paddingBlock:"2rem"}}>
        <h2>{job.title}</h2>
        <p>{[job.location,job.employment_type.replaceAll("_"," "),job.openings+" open"].filter(Boolean).join(" / ")}</p>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginBlock:"1rem"}}>{job.summary}</p>
        {!profile ? <Link href="/login">Sign in to apply</Link> : profile.role!=="user" ? null : applied.has(job.id) ? <Link href="/portal/applications">Track application</Link> :
          <details><summary>Apply for this position</summary><form action={apply} className="sourcing">
            <label>Tell us about your experience<textarea name="note" required maxLength={1500} rows={4}/></label>
            <Button name="job" value={job.id}>Submit application</Button>
          </form></details>}
      </article>)}
  </main>;
}
