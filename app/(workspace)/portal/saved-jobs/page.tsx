import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { changeAlert } from "./actions";
import { Bookmark } from "./bookmark";

type Saved = {job_id:string;title:string;available:boolean;saved_at:string};
export default async function SavedJobs({searchParams}:{searchParams:Promise<{result?:string}>}) {
  const {db}=await requireRole(["user"]);
  const [{data,error},alerts,{result}]=await Promise.all([
    db.rpc("my_saved_jobs"),
    db.from("job_alerts").select("id,title,location,employment_type").order("title"),
    searchParams
  ]);
  return <>
    <div className="ws-head"><h1>Saved jobs</h1><Link href="/jobs">Browse openings</Link></div>
    <section className="panel">
      <h2>Job alerts</h2>
      {result && <p role="status">{result==="added"?"Alert created.":result==="duplicate"?"You already have this alert.":result==="removed"?"Alert removed.":"Could not update alerts."}</p>}
      {alerts.error ? <p>Alerts unavailable.</p> : !alerts.data.length ?
        <p>Filter openings on the job board to receive portal notifications for new matches.</p> :
        alerts.data.map(a=><form key={a.id} className="sourcing" action={changeAlert}>
          <Link href={"/jobs?"+new URLSearchParams({q:a.title,location:a.location,type:a.employment_type})}>
            {[a.title,a.location,a.employment_type.replaceAll("_"," ")].filter(Boolean).join(" / ")}
          </Link>
          <Button className="ghost" name="remove" value={a.id}>Remove alert</Button>
        </form>)}
    </section>
    {error ? <p role="alert">Saved jobs unavailable.</p> : !data?.length ?
      <p>Save a job from the job board to find it here.</p> :
      (data as Saved[]).map(row=><article className="panel" key={row.job_id}>
        <h2>{row.title}</h2>
        <p>Saved {new Date(row.saved_at).toLocaleDateString("en-IN")}</p>
        {row.available ? <Link href={"/jobs?job="+row.job_id}>View position</Link> : <p>No longer listed</p>}
        <Bookmark job={row.job_id} saved/>
      </article>)}
  </>;
}
