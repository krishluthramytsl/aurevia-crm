import Link from "next/link";
import { sampleCompany, type SampleJob } from "@/lib/sample-listings";

const TYPE = { fulltime: "Full-time", contract: "Contract", contract_to_hire: "Contract to hire" };

export function SampleJobCard({ job }: { job: SampleJob }) {
  const company = sampleCompany(job.company);
  return (
    <article className="sjob" id={job.id}>
      <div className="sjob-top">
        <div>
          <h2>{job.title}</h2>
          <p><Link href={`/companies/${job.company}`}>{company?.name}</Link> · {job.location}</p>
        </div>
        <span className="sample-tag">Sample listing</span>
      </div>
      <dl>
        <div><dt>Pay</dt><dd>{job.pay}</dd></div>
        <div><dt>Type</dt><dd>{TYPE[job.employment_type]}</dd></div>
        <div><dt>Experience</dt><dd>{job.experience}</dd></div>
        <div><dt>Sponsorship</dt><dd>{job.sponsorship}</dd></div>
        <div><dt>Openings</dt><dd>{job.openings}</dd></div>
      </dl>
      <p>{job.summary}</p>
      <ul className="sjob-duties">{job.duties.map((d) => <li key={d}>{d}</li>)}</ul>
      <ul className="sjob-skills" aria-label="Skills">{job.skills.map((k) => <li key={k}>{k}</li>)}</ul>
      <Link className="button" href="/contact">Ask about roles like this</Link>
    </article>
  );
}
