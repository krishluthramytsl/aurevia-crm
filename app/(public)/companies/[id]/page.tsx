import Directory from "../directory";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleJobCard } from "@/components/sample-job";
import { sampleCompany, sampleJobs } from "@/lib/sample-listings";
import { publicDb, heading, offset, website } from "../data";
import { submitReview } from "./review-action";
import { toggleFollow } from "./follow-action";
import { SubmitButton } from "@/components/ui/submit-button";

export const dynamic = "force-dynamic";
// Reviews only show publicly once this many have been published — protects
// against a single review skewing a company's reputation.
const REVIEW_THRESHOLD = 5;
export default async function Profile({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ page?: string; review?: string; follow?: string }>;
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
  const { data: followerCount } = await db.rpc("company_follower_count", { p_client: company.client_id });
  const badge = badges as { verified: boolean; responded: number; total: number; response_rate: number | null } | null;
  const sp = await searchParams;
  const start = offset(sp.page);
  const { count: publishedCount } = await db.from("company_reviews")
    .select("id", { count: "exact", head: true })
    .eq("client_id", company.client_id).eq("status", "published");
  const gated = (publishedCount ?? 0) < REVIEW_THRESHOLD;
  const reviews = gated
    ? { data: [] as { id: string; author_name: string; rating: number; title: string | null; body: string | null; response: string | null; verified: boolean }[], error: null }
    : await db.from("company_reviews").select("id,author_name,rating,title,body,response,verified")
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
    <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", margin: "0.5rem 0" }}>
      <span style={{ color: "var(--ws-muted)" }}>{Number(followerCount ?? 0)} follower{Number(followerCount ?? 0) === 1 ? "" : "s"}</span>
      <form action={toggleFollow}>
        <input type="hidden" name="page_id" value={id} />
        <input type="hidden" name="client_id" value={company.client_id} />
        <SubmitButton className="ghost" pendingLabel="…">Follow / Unfollow</SubmitButton>
      </form>
    </div>
    {sp.follow === "on" && <p className="notice ok" role="status">You&apos;re now following this company.</p>}
    {sp.follow === "off" && <p className="notice ok" role="status">You&apos;ve unfollowed this company.</p>}
    {company.about && <p>{company.about}</p>}
    {company.culture && <section><h2>Culture</h2><p>{company.culture}</p></section>}
    {company.benefits && <section><h2>Benefits</h2><p>{company.benefits}</p></section>}
    <h2 id="reviews">Reviews {(publishedCount ?? 0) >= REVIEW_THRESHOLD && <span style={{ color: "var(--ws-muted)", fontWeight: 400 }}>({publishedCount})</span>}</h2>
    {sp.review === "thanks" && <p className="notice ok" role="status">Thanks — your review was submitted for moderation.</p>}
    {sp.review === "denied" && <p className="notice err" role="alert">Only employees placed at this company can leave a verified review.</p>}
    {gated ? <p>Reviews appear once at least {REVIEW_THRESHOLD} verified employees have reviewed this company.</p> :
      reviews.error ? <p role="alert">Reviews are temporarily unavailable.</p> :
      !reviews.data.length ? <p>No published reviews on this page.</p> :
      reviews.data.slice(0,12).map(review => <article key={review.id}>
        <strong>{review.rating} / 5 &middot; {review.author_name}</strong>
        {review.verified && <span className="pill qualified" style={{ marginLeft: "0.4rem" }}>✓ Verified</span>}
        {review.title && <h3>{review.title}</h3>}
        {review.body && <p>{review.body}</p>}
        {review.response && <blockquote style={{ borderLeft: "3px solid var(--border,#e5e7eb)", paddingLeft: "0.8rem", color: "var(--ws-muted)" }}><strong>Company response:</strong> {review.response}</blockquote>}
      </article>)}
    {!gated && <nav>{start > 0 && <Link href={"?page="+start/12+"#reviews"}>Previous reviews</Link>}
      {reviews.data && reviews.data.length > 12 && <Link href={"?page="+(start/12+2)+"#reviews"}>More reviews</Link>}</nav>}

    <section style={{ marginTop: "1.5rem" }}>
      <h3>Worked here?</h3>
      <p style={{ color: "var(--ws-muted)" }}>If we placed you at this company, you can leave an anonymous verified review. Sign in first; it is checked before it appears.</p>
      <form action={submitReview} className="form">
        <input type="hidden" name="page_id" value={id} />
        <input type="hidden" name="client_id" value={company.client_id} />
        <label>Rating
          <select name="rating" required defaultValue="5">{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} ★</option>)}</select>
        </label>
        <label>Title<input name="title" maxLength={200} placeholder="Summary" /></label>
        <label>Review<textarea name="body" rows={3} maxLength={2000} placeholder="What it was like to work here…" /></label>
        <div><SubmitButton pendingLabel="Submitting…">Submit review</SubmitButton></div>
      </form>
    </section>
  </Directory>;
}
