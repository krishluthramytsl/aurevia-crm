import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { saveSearch } from "../talent-pool/actions";
import { filters, SearchFields } from "../talent-pool/filters";

export default async function FindCandidates({searchParams}:{searchParams:Promise<Record<string,string>>}){
  const {db}=await requireRole(["admin","super_admin"]);
  const params=await searchParams;
  const values=filters(params);
  const entries=Object.entries(values);
  const page=Math.max(1,Math.min(100000,parseInt(params.page,10)||1));
  const href=(n:number)=>"?"+new URLSearchParams({...values,page:String(n)});
  let query=db.from("candidates").select("id,name,domain,visa_status,status,senior_recruiter",{count:"exact"}).order("name").order("id");
  for(const [key,value] of entries){
    query=key==="status"?query.eq(key,value):query.ilike(key,"%"+value.replace(/[\\%_*]/g,"\\$&")+"%");
  }
  const {data,count,error}=entries.length?await query.range((page-1)*25,page*25-1):{data:null,count:0,error:null};
  return <>
    <div className="ws-head"><h1>Find Candidates</h1><Link href="/crm/talent-pool">Talent pool</Link></div>
    <form className="panel sourcing" method="get"><SearchFields values={values}/><Button>Search</Button><Link href="/crm/find-candidates">Clear</Link></form>
    {!entries.length?<p>Enter at least one filter to search CRM candidates.</p>:error?<p className="notice">Search unavailable. Check the filters and retry.</p>:<>
      <form action={saveSearch} className="panel sourcing">
        {entries.map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
        <label>Search name<input required name="title" maxLength={100}/></label><Button>Save search</Button>
      </form>
      <section className="panel scroll"><h2>{count} matches</h2>
      {!data?.length?<p>No candidates on this page.</p>:<table><thead><tr><th>Name</th><th>Domain</th><th>Visa</th><th>Status</th><th>Recruiter</th><th>Pool</th></tr></thead>
      <tbody>{data.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.domain}</td><td>{c.visa_status}</td><td>{c.status}</td><td>{c.senior_recruiter}</td><td><Link href={"/crm/talent-pool?candidate="+c.id}>Add to pool</Link></td></tr>)}</tbody></table>}
      {page>1&&<Link href={href(page-1)}>Previous </Link>}{(count??0)>page*25&&<Link href={href(page+1)}>Next</Link>}
      </section>
    </>}
  </>;
}
