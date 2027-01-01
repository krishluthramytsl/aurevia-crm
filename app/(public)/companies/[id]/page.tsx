import Directory from "../directory";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleJobCard } from "@/components/sample-job";
import { sampleCompany, sampleJobs } from "@/lib/sample-listings";
import { publicDb, heading, offset, website } from "../data";

export const dynamic = "force-dynamic";
export default async function Profile({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const sample = sampleCompany(id);
  if (sample) return <Directory>
    <span className="sample-tag">Sample employer</span>
    <h1>{sample.name}</h1>
    <p>{sample.industry} &middot; {sample.location} &middot; {sample.size}</p>
    <p>{sample.about}</p>
    <section><h2>Culture</h2><p>{sample.culture}</p></section>
    <section><h2>Benefits</h2><ul>{sample.benefits.map(b => <li key={b}>{b}</li>)}</ul></section>
    <h2>Open roles</h2>
    {sampleJobs.filter(j => j.company === sample.slug).map(j => <SampleJobCard key={j.id} job={j}/>)}
  </Directory>;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound();
  const db = publicDb();
  const { data: company, error } = await db.from("company_pages")
    .select("client_id,website,about,culture,benefits").eq("id",id).eq("published",true).maybeSingle();
  if (error) return <Directory><p role="alert">This profile is temporarily unavailable.</p></Directory>;
  if (!company) notFound();
  const { data: badges } = await db.rpc("company_badges", { p_client_id: company.client_id }).maybeSingle();
  const badge = badges as { verified: boolean; responded: number; total: number; response_rate: number | null } | null;
  const start = offset((await searchParams).page);
  const reviews = await db.from("company_reviews").select("id,author_name,rating,title,body")
    .eq("client_id",company.client_id).eq("status","published")
    .order("created_at",{ascending:false}).order("id").range(start,start+12);
  const url = website(company.website);
  return <Directory>
    <h1>{heading(company)}</h1>
    {badge && (badge.verified || (badge.total >= 5 && badge.response_rate !== null)) && (
      <p style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", margin: "0.4rem 0" }}>
        {badge.verified && <span className="pill qualified">✓ Verified employer</span>}
        {badge.total >= 5 && badge.response_rate !== null && <span className="pill">Responds to {badge.response_rate}% of submissions</span>}
      </p>
    )}
    {url && <a href={url.href} rel="noopener noreferrer" target="_blank">Visit website &nearr;</a>}
    {company.about && <p>{company.about}</p>}
    {company.culture && <section><h2>Culture</h2><p>{company.culture}</p></section>}
    {company.benefits && <section><h2>Benefits</h2><p>{company.benefits}</p></section>}
    <h2 id="reviews">Reviews</h2>
    {reviews.error ? <p role="alert">Reviews are temporarily unavailable.</p> :
      !reviews.data.length ? <p>No published reviews on this page.</p> :
      reviews.data.slice(0,12).map(review => <article key={review.id}>
        <strong>{review.rating} / 5 &middot; {review.author_name}</strong>
        {review.title && <h3>{review.title}</h3>}
        {review.body && <p>{review.body}</p>}
      </article>)}
    <nav>{start > 0 && <Link href={"?page="+start/12+"#reviews"}>Previous reviews</Link>}
      {reviews.data && reviews.data.length > 12 && <Link href={"?page="+(start/12+2)+"#reviews"}>More reviews</Link>}</nav>
  </Directory>;
}
