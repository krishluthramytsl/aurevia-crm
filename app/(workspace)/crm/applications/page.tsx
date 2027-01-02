import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { ApplicationReview } from "./review";
import { stages as reviewStages } from "./stages";

const stages = [...reviewStages, "Withdrawn"];

// SLA: an application sitting in an early stage past this many days is overdue
// for a recruiter touch (in-app nudge; automated delivery needs a cron runner).
const SLA_DAYS = 3;
const SLA_STAGES = ["Received", "Reviewing"];
function slaOverdue(status: string, created_at: string): boolean {
  if (!SLA_STAGES.includes(status)) return false;
  return Date.now() - new Date(created_at).getTime() > SLA_DAYS * 86400000;
}

export default async function Applications({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const {db} = await requireRole(["admin","super_admin"]);
  const params = await searchParams;
  const stage = stages.find(s=>s===params.stage) ?? "";
  const q = typeof params.q==="string" ? params.q.trim().slice(0,100) : "";
  const page = Math.min(100000,Math.max(1,parseInt(params.page,10)||1));
  const days = ["1","3","7","14"].includes(params.days) ? params.days : "";
  const filters={stage,q,days,page:String(page)};
  const href = (n:number) => "/crm/applications?"+new URLSearchParams({...filters,page:String(n)});
  let query = db.from("job_applications").select("*",{count:"exact"})
    .order("created_at",{ascending:Boolean(days)}).order("job_id").order("applicant");
  if (days) query=query.lt("created_at",new Date(Date.now()-Number(days)*86400000).toISOString());
  if (stage) query=query.eq("status",stage);
  if (q) query=query.ilike("applicant_name","%"+q.replace(/[\\%_*]/g,"\\$&")+"%");
  const {data,error,count} = await query.range((page-1)*20,page*20-1);
  return <>
    <div className="ws-head"><div><h1>Website applications</h1>
      <p>Review candidates across job orders. Each update sends a portal notification.</p></div></div>
    <form method="get" className="panel sourcing">
      <label>Applicant name<input name="q" defaultValue={q} maxLength={100}/></label>
      <label>Status<select name="stage" defaultValue={stage}><option value="">All statuses</option>
        {stages.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Application age<select name="days" defaultValue={days}>
        <option value="">Any age</option>
        {[1,3,7,14].map(n=><option key={n} value={n}>Older than {n} {n===1?"day":"days"}</option>)}
      </select></label>
      <Button>Filter</Button><Link href="/crm/applications">Reset</Link>
    </form>
    <Link className="text-link" href="/crm/applications?stage=Received&days=3">Received over 3 days ago</Link>
    {params.status==="reviewed" && <p role="status">Update sent.</p>}
    {params.status==="review-error" && <p role="alert">Update failed. Check the latest review and try again.</p>}
    {error ? <p role="alert">Applications unavailable. Please retry.</p> : <>
      <p>{count} applications{(() => { const n = data.filter(a=>slaOverdue(a.status,a.created_at)).length; return n ? ` · ${n} overdue SLA on this page` : ""; })()}</p>
      {!data.length && <p>No applications on this page.</p>}
      {data.map(a=><section className="panel" key={a.job_id+a.applicant+a.revision}>
        <h2><Link href={"/crm/jobs/"+a.job_id}>{a.job_title}</Link>
          {slaOverdue(a.status,a.created_at) && <span className="pill rejected" style={{marginLeft:"0.5rem"}}>⚠ SLA overdue ({Math.floor((Date.now()-new Date(a.created_at).getTime())/86400000)}d)</span>}
        </h2>
        <ApplicationReview application={a} inbox={filters}/>
      </section>)}
      <nav className="ws-toolbar" aria-label="Application pages">
        {page>1 && <Link href={href(page-1)}>Previous</Link>}
        {(count??0)>page*20 && <Link href={href(page+1)}>Next</Link>}
      </nav>
    </>}
  </>;
}
