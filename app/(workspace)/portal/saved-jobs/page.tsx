import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Bookmark } from "./bookmark";

type Saved = {job_id:string;title:string;available:boolean;saved_at:string};
export default async function SavedJobs() {
  const {db}=await requireRole(["user"]);
  const {data,error}=await db.rpc("my_saved_jobs");
  return <>
    <div className="ws-head"><h1>Saved jobs</h1><Link href="/jobs">Browse openings</Link></div>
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
