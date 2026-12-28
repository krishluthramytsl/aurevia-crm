import Directory from "./directory";
import Link from "next/link";
import { publicDb, heading, offset } from "./data";
import { sampleCompanies, sampleJobs } from "@/lib/sample-listings";
import styles from "./directory.module.css";

export const metadata = { title: "Companies" };
export const dynamic = "force-dynamic";
export default async function Companies({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const start = offset((await searchParams).page);
  const { data, error } = await publicDb().from("company_pages")
    .select("id,about,website").eq("published", true).order("id").range(start,start+12);
  // Samples appear only while no real profile is published (or the table is not set up yet).
  const useSamples = !!error || (!data.length && start === 0);
  return <Directory>
    <h1>Explore companies</h1>
    {useSamples ? <>
      <p>These are sample employers that show how company profiles appear here.</p>
      <div className={styles.grid}>{sampleCompanies.map(c =>
        <article key={c.slug}>
          <span className="sample-tag">Sample employer</span>
          <h2><Link href={"/companies/"+c.slug}>{c.name}</Link></h2>
          <p><strong>{c.industry}</strong><br/>{c.location} &middot; {c.size}</p>
          <p>{c.about}</p>
          <Link href={"/companies/"+c.slug}>Profile and {sampleJobs.filter(j => j.company === c.slug).length} open roles &rarr;</Link>
        </article>)}</div>
    </> :
      !data.length ? <p>No published profiles on this page.</p> :
      <div className={styles.grid}>{data.slice(0,12).map(company =>
        <article key={company.id}>
          <h2><Link href={"/companies/"+company.id}>{heading(company)}</Link></h2>
          <p>{company.about && company.about.length > 180 ? company.about.slice(0,180)+"..." : company.about}</p>
          <Link href={"/companies/"+company.id}>Profile and reviews &rarr;</Link>
        </article>)}</div>}
    <nav>{start > 0 && <Link href={"?page="+start/12}>Previous companies</Link>}
      {data && data.length > 12 && <Link href={"?page="+(start/12+2)}>More companies</Link>}</nav>
  </Directory>;
}
