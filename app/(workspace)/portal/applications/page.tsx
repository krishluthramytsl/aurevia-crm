import { similarJobs } from "../../crm/sourcing/match";
import Link from "next/link";
import { requireRole } from "@/lib/access";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

async function withdraw(form:FormData) {
  "use server";
  const {db} = await requireRole(["user"]);
  const job = String(form.get("job"));
  const {error} = await db.rpc("withdraw_application",{p_job:job,p_revision:form.get("revision")});
  if (!error) {
    revalidatePath("/crm/applications");
    revalidatePath("/crm/jobs/"+job);
    revalidatePath("/portal/applications");
  }
  redirect("/portal/applications?result="+(error?"changed":"withdrawn"));
}

export default async function Applications({searchParams}:{searchParams:Promise<{result?:string}>}) {
  const {result} = await searchParams;
  const { db, profile } = await requireRole(["user"]);
  const { data, error } = await db.from("job_applications")
    .select("job_id,job_title,status,feedback,created_at,note,revision")
    .eq("applicant",profile.id).order("created_at",{ascending:false});
  const applied = new Set<string>(data?.map(a=>a.job_id));
  const openings = data?.some(a=>a.status==="Declined")
    ? await db.rpc("list_open_jobs").select("id,title,location").limit(200)
    : null;
  return <>
    <div className="ws-head"><h1>My applications</h1><Link href="/jobs">Browse jobs</Link></div>
    {result==="withdrawn" && <p role="status">Application withdrawn.</p>}
    {result==="changed" && <p role="alert">Could not withdraw. Check the latest status before retrying.</p>}
    {error ? <p role="alert">Applications unavailable. Please try again later.</p> :
      !data?.length ? <p>No applications yet.</p> : data.map(a=>{
        const suggestions = a.status==="Declined" && Array.isArray(openings?.data)
          ? similarJobs(a.job_title,openings.data,applied) : [];
        return <article className="panel" key={a.job_id} style={{overflowWrap:"anywhere"}}>
          <h2>{a.job_title}</h2>
          <p><strong>{a.status}</strong> &middot; Applied {new Date(a.created_at).toLocaleDateString("en-IN")}</p>
          {a.feedback && <p style={{whiteSpace:"pre-wrap"}}><strong>Recruiter update</strong><br/>{a.feedback}</p>}
          {a.status==="Declined" && <section>
            <h3>Similar openings</h3>
            {suggestions.length ? <ul>{suggestions.map(({job,keywords})=>
              <li key={job.id}>
                <Link className="text-link" href={"/jobs?job="+job.id}>{job.title}</Link>
                {job.location && " / "+job.location} &middot; Shared terms: {keywords.join(", ")}
              </li>)}</ul> : <p>{openings?.error?"Suggestions unavailable.":"No similar openings found."}</p>}
            <Link href={"/jobs?q="+encodeURIComponent(a.job_title)}>Search this title or set an alert</Link>
          </section>}
          <details><summary>Your application</summary><p style={{whiteSpace:"pre-wrap"}}>{a.note}</p></details>
          {!["Declined","Withdrawn"].includes(a.status) && <details>
            <summary>Withdraw application</summary>
            <form action={withdraw}>
              <p>This is permanent. You cannot reapply to this job order.</p>
              <input type="hidden" name="revision" value={a.revision}/>
              <Button name="job" value={a.job_id}>Confirm withdrawal</Button>
            </form>
          </details>}
        </article>;})}
  </>;
}
