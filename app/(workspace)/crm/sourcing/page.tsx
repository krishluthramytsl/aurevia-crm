import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/access";
import { matcher } from "./match";

type Candidate = { id: string; name: string; domain: string | null };
type Job = { id: string; title: string; location: string | null; description: string | null };

export default async function Sourcing({ searchParams }: {
  searchParams: Promise<{ job?: string; page?: string }>;
}) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const params = await searchParams;
  const jobs = await db.from("job_orders").select("id,title,location,description", {count:"exact"})
    .eq("status","open").gt("openings",0).order("created_at",{ascending:false}).order("id").limit(200);
  if (jobs.error) return <p role="alert">Could not load open jobs. Refresh to retry.</p>;
  const choices: Job[] = jobs.data ?? [];
  const job = choices.find(item => item.id === params.job);
  const people: Candidate[] = [];
  if (job) {
    // Filter the embedded relation before the anti-join so submissions to other jobs stay eligible.
    for (let start = 0; ; ) {
      const batch = await db.from("candidates")
        .select("id,name,domain,prior:submissions()", {count:"exact"})
        .in("status",["active","resume","interviewing"]).not("domain","is",null)
        .eq("prior.job_order_id",job.id).is("prior",null)
        .order("id").range(start,start+499);
      if (batch.error || batch.count == null) return <p role="alert">Could not rank candidates. <Link href="/crm/sourcing">Choose another job</Link></p>;
      people.push(...(batch.data ?? []));
      start = people.length;
      if (!batch.data?.length || start >= batch.count) break;
    }
  }
  const score = matcher(job?.title ?? "", job?.description ?? null);
  const ranked = people.map(person => ({...person,...score(person.domain)}))
    .filter(person => person.points > 0)
    .sort((a,b) => b.points-a.points || b.titleHits.length-a.titleHits.length || a.id.localeCompare(b.id));
  const pages = Math.max(1,Math.ceil(ranked.length/25));
  const page = Math.min(pages, Math.max(1,parseInt(params.page ?? "",10)||1));
  const url = (n:number) => "/crm/sourcing?job="+job?.id+"&page="+n;
  return <>
    <div className="ws-head"><div><h1>Smart Sourcing</h1>
      <p>Compare candidate domains with an open job before adding people to a talent pool.</p>
    </div><Link href="/crm/find-candidates">Search all candidates</Link></div>
    {choices.length ? <form className="panel sourcing" method="get">
      <label>Open job<select name="job" required defaultValue={job?.id ?? ""}>
        <option value="">Choose a job</option>
        {choices.map(item => <option key={item.id} value={item.id}>{item.title} {item.location} ({item.id.slice(0,8)})</option>)}
      </select></label><Button>Find matches</Button>
      {(jobs.count??0)>choices.length && <span>Showing the latest {choices.length} open jobs.</span>}
    </form> : <p>No open jobs with vacancies. <Link href="/crm/jobs">View job orders</Link></p>}
    {params.job && !job && <p role="alert">This job is unavailable. Choose another open job.</p>}
    {job && <section className="panel scroll">
      <h2>{ranked.length} matches for {job.title}</h2>
      <p>Each distinct domain term earns 3 points for a title match or 1 for a description-only match. Scores measure word overlap. Review qualifications separately.</p>
      <p>Checked {people.length} active, resume-stage or interviewing candidates with a recorded domain and no submission to this job.</p>
      {ranked.length ? <>
        <table><thead><tr><th>Candidate</th><th>Domain</th><th>Points</th><th>Title terms</th><th>Description terms</th><th>Review</th></tr></thead>
        <tbody>{ranked.slice((page-1)*25,page*25).map(person => <tr key={person.id}>
          <td>{person.name}</td><td>{person.domain}</td><td>{person.points}</td>
          <td>{person.titleHits.join(", ") || "-"}</td><td>{person.detailHits.join(", ") || "-"}</td>
          <td><Link href={"/crm/talent-pool?candidate="+person.id}>Add to pool</Link></td>
        </tr>)}</tbody></table>
        <nav aria-label="Results">{page>1 && <Link href={url(page-1)}>Previous</Link>} Page {page} of {pages} {page<pages && <Link href={url(page+1)}>Next</Link>}</nav>
      </> : <p>No matching terms. Try another job or search all candidates.</p>}
    </section>}
  </>;
}
