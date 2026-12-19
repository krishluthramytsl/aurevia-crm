import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";

async function resolve(form:FormData) {
  "use server";
  const {db}=await requireRole(["admin","super_admin"]);
  const {data,error}=await db.rpc("resolve_job_report",{p_id:form.get("id"),p_decision:form.get("decision")});
  if(!error) {
    revalidatePath("/jobs");
    revalidatePath("/crm/jobs/"+data);
    revalidatePath("/portal/saved-jobs");
  }
  revalidatePath("/crm/job-reports");
  redirect("/crm/job-reports?result="+(error?"error":"resolved"));
}

export default async function Reports({searchParams}:{searchParams:Promise<{result?:string}>}) {
  const {db}=await requireRole(["admin","super_admin"]);
  const {result}=await searchParams;
  const {data,error,count}=await db.from("job_reports")
    .select("id,job_id,reason,details,created_at,job_orders(title)",{count:"exact"})
    .is("decision",null).order("created_at").limit(50);
  return <>
    <div className="ws-head"><h1>Job reports</h1></div>
    {result && <p role="status">{result==="resolved"?"Report resolved.":"Could not resolve. Refresh and retry."}</p>}
    {error?<p role="alert">Reports unavailable.</p>:<>
      <p>{count} pending. Showing the oldest 50 first.</p>
      {data.map(r=>{
        const job=Array.isArray(r.job_orders)?r.job_orders[0]:r.job_orders;
        return <article className="panel" key={r.id}>
          <h2><Link href={"/crm/jobs/"+r.job_id}>{job?.title??"View job order"}</Link></h2>
          <strong>{r.reason}</strong> &middot; {new Date(r.created_at).toLocaleDateString("en-IN")}
          <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{r.details}</p>
          <form action={resolve} className="sourcing">
            <input type="hidden" name="id" value={r.id}/>
            <Button name="decision" value="Dismissed">Dismiss report</Button>
            <details><summary>Unpublish listing</summary>
              <p>This clears the public description and removes the job from search.</p>
              <Button name="decision" value="Unpublished">Confirm unpublish</Button>
            </details>
          </form>
        </article>;
      })}
    </>}
  </>;
}
