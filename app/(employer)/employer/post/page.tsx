import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { postRole } from "../actions";

export const metadata = { title: "Post a role" };

export default async function PostRole({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [, q] = await Promise.all([requireRole(["employer"]), searchParams]);
  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Post a role</h1>
          <p>This raises a hiring request. A recruiter reviews it, then publishes it to the job board.</p>
        </div>
        <Link className="text-link" href="/employer">← Dashboard</Link>
      </div>
      {q.status === "submitted" && <div className="notice ok" role="status">Role submitted for review.</div>}
      {q.status === "error" && <div className="notice err" role="alert">Could not submit. Check the form.</div>}
      <section className="panel">
        <form className="form" action={postRole}>
          <div className="form two">
            <label>Title<input name="title" required maxLength={200} /></label>
            <label>Openings<input name="openings" type="number" min={1} max={9999} defaultValue={1} /></label>
            <label>Type
              <select name="employment_type" defaultValue="fulltime">
                <option value="fulltime">Full-time</option>
                <option value="contract">Contract</option>
                <option value="contract_to_hire">Contract-to-hire</option>
              </select>
            </label>
            <label>Seniority<input name="seniority" maxLength={60} placeholder="e.g. Senior" /></label>
            <label>Work mode
              <select name="work_mode" defaultValue="">
                <option value="">Unspecified</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </label>
            <label>Target budget / pay<input name="target_budget" maxLength={120} placeholder="e.g. 18–24 LPA" /></label>
          </div>
          <label>Must-haves<textarea name="must_haves" rows={2} maxLength={2000} placeholder="Non-negotiable skills" /></label>
          <label>Description<textarea name="description" rows={4} maxLength={8000} /></label>
          <div><SubmitButton pendingLabel="Submitting…">Submit for review</SubmitButton></div>
        </form>
      </section>
    </>
  );
}
