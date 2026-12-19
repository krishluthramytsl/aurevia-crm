import Directory from "./directory";
import Link from "next/link";
import { publicDb, heading, offset } from "./data";
import styles from "./directory.module.css";

export const metadata = { title: "Companies" };
export const dynamic = "force-dynamic";
export default async function Companies({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const start = offset((await searchParams).page);
  const { data, error } = await publicDb().from("company_pages")
    .select("id,about,website").eq("published", true).order("id").range(start,start+12);
  return <Directory>
    <h1>Explore companies</h1>
    {error ? <p role="alert">Company profiles are temporarily unavailable.</p> :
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
