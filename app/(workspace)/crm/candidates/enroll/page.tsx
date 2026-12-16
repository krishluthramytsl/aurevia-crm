import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { createCandidate } from "../actions";

export default async function EnrollCandidate({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ profile }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  return (
    <>
      <h1>Quick Candidate Enrollment</h1>
      <p>Fast Sales Intake — capture the essentials now, enrich the profile later in the pipeline.</p>

      {status === "error" && <div className="notice err" role="alert">Could not enroll the candidate. The candidates table may not be set up yet.</div>}

      <div className="panel">
        <form className="form" action={createCandidate}>
          <div className="form two">
            <label>
              Candidate Name
              <input name="name" required maxLength={120} />
            </label>
            <label>
              Contact
              <input name="contact" maxLength={40} placeholder="Primary phone" />
            </label>
            <label>
              Secondary Phone
              <input name="secondary_phone" maxLength={40} />
            </label>
            <label>
              Email
              <input name="email" type="email" maxLength={254} />
            </label>
            <label>
              Sales Owner
              <input name="sales_owner_display" value={profile.full_name || "You"} readOnly />
            </label>
            <label>
              Gender
              <select name="gender" defaultValue="">
                <option value="">Select…</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Date of Birth
              <input name="dob" type="date" />
            </label>
            <label>
              Join Date
              <input name="join_date" type="date" />
            </label>
            <label>
              Domain
              <input name="domain" maxLength={120} placeholder="e.g. Java, QA, Data" />
            </label>
          </div>
          <div><Button type="submit">Enroll Candidate</Button></div>
        </form>
      </div>
    </>
  );
}
