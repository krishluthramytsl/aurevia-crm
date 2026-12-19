import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { addToPool, removeFromPool, saveSearch } from "./actions";
import { filters, SearchFields } from "./filters";

const messages:Record<string,string>={
  error:"Could not save. Check the form and try again.",empty:"Enter at least one filter.",
  add_to_pool:"Candidate is in the pool.",remove_from_pool:"Removed from this tag.",save_search:"Search saved."
};
export default async function TalentPool({searchParams}:{searchParams:Promise<{candidate?:string,result?:string}>}){
  const {db}=await requireRole(["admin","super_admin"]);
  const {candidate,result}=await searchParams;
  let picker=db.from("candidates").select("id,name,domain").order("name");
  if(candidate) picker=picker.eq("id",candidate);
  const [people,pool,saved]=await Promise.all([
    picker.limit(200),
    db.from("talent_pool").select("id,tag,note,candidates(name)").order("tag"),
    db.from("saved_searches").select("id,name,filters").order("created_at",{ascending:false})
  ]);
  const rows=pool.data??[];
  const tags=Array.from(new Set(rows.map(row=>String(row.tag))));
  return <>
    <div className="ws-head"><h1>Talent Pool</h1><Link href="/crm/find-candidates">Find candidates</Link></div>
    {result&&Object.hasOwn(messages,result)&&<p className="notice">{messages[result]}</p>}
    {(people.error||pool.error||saved.error)&&<p className="notice">Some records are unavailable. Check database setup and access.</p>}
    <form className="panel sourcing" action={addToPool}>
      <label>Candidate<select required name="candidate" defaultValue={candidate??""}>
        <option value="">Choose a candidate</option>
        {people.data?.map(c=><option key={c.id} value={c.id}>{c.name} {c.domain}</option>)}
      </select></label>
      <label>Tag<input required name="tag" maxLength={60}/></label>
      <label>Note<input name="note" maxLength={500}/></label><Button disabled={!!pool.error}>Add to pool</Button>
      <Link href="/crm/find-candidates">Search all candidates</Link>
    </form>
    {!pool.error&&!tags.length&&<p>Add a candidate to start your first group.</p>}
    {tags.map(tag=><section className="panel" key={tag}><h2>{tag}</h2>
      {rows.filter(row=>row.tag===tag).map(row=>{
        const person=Array.isArray(row.candidates)?row.candidates[0]:row.candidates;
        return <form key={row.id} action={removeFromPool} className="sourcing">
          <strong>{person?.name??"Candidate"}</strong><span>{row.note}</span>
          <Button name="id" value={row.id}>Remove</Button></form>;
      })}
    </section>)}
    <section className="panel"><h2>My saved searches</h2>
      {saved.data?.map(s=><p key={s.id}><Link href={"/crm/find-candidates?"+new URLSearchParams(filters(s.filters))}>{s.name}</Link></p>)}
      <form action={saveSearch} className="sourcing">
        <label>Search name<input name="title" maxLength={100} required/></label>
        <SearchFields/><Button disabled={!!saved.error}>Save search</Button>
      </form>
    </section>
  </>;
}
