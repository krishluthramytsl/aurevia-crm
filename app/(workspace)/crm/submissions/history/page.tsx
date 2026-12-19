import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/access";
import { z } from "zod";

export default async function SubmissionHistory({searchParams}:{searchParams:Promise<{id?:string}>}) {
  const {db}=await requireRole(["admin","super_admin"]);
  const id=z.string().uuid().safeParse((await searchParams).id);
  if(!id.success) notFound();
  const {data,error}=await db.from("submission_stage_events")
    .select("event_id,previous_stage,stage,recorded_at,origin")
    .eq("submission_id",id.data).order("event_id",{ascending:false}).limit(100);
  return <section className="panel scroll">
    <Link href="/crm/submissions">Back to submissions</Link>
    <h1>Stage history</h1>
    {error ? <p role="alert">History unavailable.</p> : !data?.length ? <p>No recorded changes.</p> :
      <ol>{data.map(event=><li key={event.event_id}>
        <strong>{event.origin==="baseline" ? "Already open at tracking start" : event.previous_stage || "Created"} &rarr; {event.stage}</strong>
        {" "}<time dateTime={event.recorded_at}>{new Date(event.recorded_at).toUTCString()}</time>
      </li>)}</ol>}
    {data?.length===100 && <p>Showing the latest 100 records.</p>}
  </section>;
}
