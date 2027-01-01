import { ReportJob } from "./report";
import { SampleJobCard } from "@/components/sample-job";
import { sampleJobs } from "@/lib/sample-listings";
import { changeAlert } from "@/app/(workspace)/portal/saved-jobs/actions";
import { Bookmark } from "@/app/(workspace)/portal/saved-jobs/bookmark";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { optionalProfile, requireRole } from "@/lib/access";
import { database } from "@/lib/supabase";
import { getLocale } from "@/lib/i18n-server";
import { translator } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Kinetic } from "@/components/fx";

export const metadata = { title: "Open positions" };

async function apply(form: FormData) {
  "use server";
  const { db } = await requireRole(["user"]);
  const note = String(form.get("note") ?? "");
  const qc = Math.min(10, parseInt(String(form.get("qcount") ?? "0"), 10) || 0);
  let extra = "";
  for (let i = 0; i < qc; i++) {
    const p = String(form.get("q" + i) ?? "").trim();
    const a = String(form.get("a" + i) ?? "").trim();
    if (p) extra += `\nQ: ${p}\nA: ${a || "—"}`;
  }
  const composed = (extra ? note + "\n\nScreening:" + extra : note).slice(0, 1500);
  const { error } = await db.rpc("apply_for_job", { p_job: form.get("job"), p_note: composed });
  revalidatePath("/jobs");
  redirect("/jobs?result=" + (error ? error.code === "23505" ? "duplicate" : "error" : "sent"));
}

type Job = { id:string; title:string; location:string|null; employment_type:string; openings:number; summary:string; featured?:boolean };
import { cityTier, TIER_LABEL } from "@/lib/citytier";

export default async function Jobs({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const [db, profile, params, locale] = await Promise.all([database(), optionalProfile(), searchParams, getLocale()]);
  const tr = translator(locale);
  const clean = (v:string) => typeof v==="string" ? v.trim().slice(0,100) : "";
  const q=clean(params.q), location=clean(params.location), jobId=clean(params.job);
  const types = {fulltime:"Full-time",contract:"Contract",contract_to_hire:"Contract to hire"};
  const type=Object.hasOwn(types,params.type)?params.type:"";
  const tiers={remote:1,metro:1,tier1:1,tier2:1,other:1};
  const tier=Object.hasOwn(tiers,params.tier)?params.tier:"";
  const page=Math.max(1,Math.min(100000,parseInt(params.page,10)||1));
  const href=(n:number)=>"/jobs?"+new URLSearchParams({q,location,type,tier,page:String(n)});
  const pattern=(v:string)=>"%"+v.replace(/[\\%_*]/g,"\\$&")+"%";
  let query=db.rpc("list_open_jobs");
  if(jobId) query=query.eq("id",jobId);
  if(q) query=query.ilike("title",pattern(q));
  if(location) query=query.ilike("location",pattern(location));
  if(type) query=query.eq("employment_type",type);
  // Tier is a computed classification of `location`, so it can't be a SQL filter:
  // fetch a wide window and filter + paginate in JS. Without a tier, paginate in SQL.
  const jobs=tier ? await query.range(0,199) : await query.range((page-1)*12,page*12);
  const fetched=((jobs.data??[]) as Job[]);
  const matched=tier ? fetched.filter(j=>cityTier(j.location)===tier) : fetched;
  const rows=tier ? matched.slice((page-1)*12,(page-1)*12+12) : matched.slice(0,12);
  const hasNext=tier ? matched.length>page*12 : (jobs.data?.length??0)>12;
  // Samples appear only while no real job is published (or the job list is not set up yet).
  let useSamples=!!jobs.error;
  if(!jobs.error && !rows.length && !jobId) {
    const any=q||location||type||tier||page>1 ? await db.rpc("list_open_jobs").limit(1) : jobs;
    useSamples=!any.error && !any.data?.length;
  }
  const has=(text:string,part:string)=>text.toLowerCase().includes(part.toLowerCase());
  const samples=useSamples ? sampleJobs.filter(j=>has(j.title,q)&&has(j.location,location)&&(!type||j.employment_type===type)&&(!tier||cityTier(j.location)===tier)) : [];
  const ids=rows.map(j=>j.id);
  const candidate=profile?.role==="user";
  const [own,saved]=candidate && ids.length ? await Promise.all([
    db.from("job_applications").select("job_id").eq("applicant",profile.id).in("job_id",ids),
    db.from("saved_jobs").select("job_id").eq("candidate",profile.id).in("job_id",ids)
  ]) : [{data:[],error:null},{data:[],error:null}];
  const bookmarks=new Set(saved.data?.map(row=>row.job_id));
  const applied = new Set(own.data?.map(row=>row.job_id));
  const qmap=new Map<string,string[]>();
  if(candidate && ids.length){
    const qres=await Promise.all(ids.map(id=>db.rpc("job_questions",{p_job:id})));
    ids.forEach((id,i)=>{ const d=qres[i]; if(!d.error && Array.isArray(d.data)) qmap.set(id, d.data as string[]); });
  }
  const schemaType:Record<string,string>={fulltime:"FULL_TIME",contract:"CONTRACTOR",contract_to_hire:"CONTRACTOR"};
  const jobsLd = rows.length ? {
    "@context":"https://schema.org","@type":"ItemList",
    itemListElement: rows.map((j,i)=>({
      "@type":"ListItem", position:i+1,
      item:{
        "@type":"JobPosting", title:j.title, description:j.summary,
        ...(schemaType[j.employment_type]?{employmentType:schemaType[j.employment_type]}:{}),
        ...(j.location?{jobLocation:{"@type":"Place",address:{"@type":"PostalAddress",addressLocality:j.location}}}:{}),
        hiringOrganization:{"@type":"Organization",name:"Aurevia",sameAs:"https://aurevia.com"},
        url:`https://aurevia.com/jobs?job=${j.id}`, directApply:true,
      },
    })),
  } : null;
  return <main>
    {jobsLd && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jobsLd)}}/>}
    <section className="hero-mesh" style={{minHeight:"clamp(340px,44vh,440px)"}}>
      <span className="mesh" aria-hidden/>
      <span className="mesh-grid" aria-hidden/>
      <div className="wrap"><div className="hero-inner">
        <p className="hero-eyebrow">Careers</p>
        <Kinetic as="h1" text={tr("jobs.title")}/>
      </div></div>
    </section>
    <section className="wrap section">
    <form className="sourcing" method="get"><label>Job title<input name="q" defaultValue={q} maxLength={100}/></label>
      <label>Location<input name="location" defaultValue={location} maxLength={100}/></label>
      <label>Employment type<select name="type" defaultValue={type}><option value="">All types</option>
        {Object.entries(types).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>City tier<select name="tier" defaultValue={tier}><option value="">All locations</option>
        {Object.keys(tiers).map(key=><option key={key} value={key}>{TIER_LABEL[key as keyof typeof TIER_LABEL]}</option>)}
      </select></label>
      {candidate && <Link href="/portal/saved-jobs">Saved jobs</Link>}
      <Button>{tr("jobs.search")}</Button><Link href="/jobs">{tr("jobs.clear")}</Link><Link href="/companies">Explore companies</Link><Link href="/quick-apply">No CV? Quick apply</Link></form>
    {candidate && !jobId && (q || location || type) && <form action={changeAlert}>
      <input type="hidden" name="title" value={q}/>
      <input type="hidden" name="location" value={location}/>
      <input type="hidden" name="employment_type" value={type}/>
      <Button className="ghost">Notify me of new matches</Button>
    </form>}
    {saved.error && <p role="alert">Bookmarks unavailable. You can still apply.</p>}
    {params.result && <p role="status" className="notice">{params.result==="sent"?"Application received.":params.result==="duplicate"?"You already applied.":"Could not apply. Check that the position is still open."}</p>}
    {useSamples ? <>
      <p className="notice">These are sample listings that show how roles appear here. Tell us your goals and we&apos;ll contact you about live openings.</p>
      {samples.length ? samples.map(job=><SampleJobCard key={job.id} job={job}/>) : <p>No matching positions.</p>}
    </> : own.error ? <p role="alert">Open positions are temporarily unavailable.</p> :
      !rows.length ? <p>{jobId?"This position is no longer listed.":q||location||type||tier||page>1?"No matching positions.":tr("jobs.none")}</p> :
      rows.map(job=><article key={job.id} style={{borderTop:"1px solid var(--border-strong)",paddingBlock:"2rem"}}>
        {job.featured && <span className="pill qualified" style={{marginBottom:"0.5rem",display:"inline-block"}}>Featured</span>}
        <h2>{job.title}</h2>
        <p>{[job.location,job.employment_type.replaceAll("_"," "),job.openings+" open"].filter(Boolean).join(" / ")}</p>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginBlock:"1rem"}}>{job.summary}</p>
        {candidate && !saved.error && <Bookmark job={job.id} saved={bookmarks.has(job.id)}/>}
        {!profile ? <Link href="/login">Sign in to apply</Link> : profile.role!=="user" ? null : applied.has(job.id) ? <Link href="/portal/applications">{tr("jobs.applied")}</Link> :
          <details><summary>{tr("jobs.apply")}</summary><form action={apply} className="sourcing">
            <label>Tell us about your experience<textarea name="note" required maxLength={1500} rows={4}/></label>
            {(qmap.get(job.id)??[]).map((qq,i)=><label key={i}>{qq}
              <input type="hidden" name={`q${i}`} value={qq}/>
              <input name={`a${i}`} maxLength={500} required/>
            </label>)}
            <input type="hidden" name="qcount" value={(qmap.get(job.id)??[]).length}/>
            <Button name="job" value={job.id}>Submit application</Button>
          </form></details>}
        {candidate && <ReportJob job={job.id}/>}
      </article>)}
    <nav className="sourcing" aria-label="Job pages">
      {page>1 && <Link href={href(page-1)}>Previous</Link>}
      {hasNext && <Link href={href(page+1)}>Next</Link>}
    </nav>
    </section>
  </main>;
}
