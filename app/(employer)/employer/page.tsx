import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { updateCompany, inviteMember, removeMember } from "./actions";

type Member = { member: string; company_role: string; profiles: { full_name: string | null } | { full_name: string | null }[] | null };
function oneOf<T>(v: T | T[] | null | undefined): T | undefined { return Array.isArray(v) ? v[0] : (v ?? undefined); }

export const metadata = { title: "Employer dashboard" };

const JOB_PILL: Record<string, string> = { open: "qualified", on_hold: "contacted", filled: "completed", closed: "closed" };
const REQ_PILL: Record<string, string> = { pending: "new", approved: "completed", rejected: "closed" };

export default async function EmployerHome({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db, profile }, q] = await Promise.all([requireRole(["employer"]), searchParams]);
  const { data: company } = await db
    .from("clients")
    .select("id,name,website,location,status,kyc_status")
    .eq("employer_profile", profile.id)
    .maybeSingle();

  const [jobsRes, reqsRes] = await Promise.all([
    company ? db.from("job_orders").select("id,title,status,openings").eq("client_id", company.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    company ? db.from("job_requests").select("id,title,status,created_at").eq("client_id", company.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const jobs = jobsRes.data ?? [];
  const reqs = reqsRes.data ?? [];
  const { data: memData } = company
    ? await db.from("company_members").select("member,company_role,profiles(full_name)").eq("client_id", company.id)
    : { data: [] };
  const members = (memData as Member[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{company?.name ?? "Your company"}</h1>
          <p>Post roles and track applicants. Our recruiters review and publish each role.</p>
        </div>
        <Button asChild><Link href="/employer/post">Post a role</Link></Button>
      </div>
      {q.status === "company-saved" && <div className="notice ok" role="status">Company details saved.</div>}
      {q.status === "invite-sent" && <div className="notice ok" role="status">Team updated.</div>}
      {q.status === "invite-unknown" && <div className="notice err" role="alert">No account found for that email. They must sign up first.</div>}
      {q.status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Company details
          {company?.kyc_status === "verified" && <span className="pill completed" style={{ marginLeft: "0.5rem" }}>✓ Verified</span>}
        </h2>
        <form className="form" action={updateCompany}>
          <div className="form two">
            <label>Name<input name="name" required maxLength={160} defaultValue={company?.name ?? ""} /></label>
            <label>Website<input name="website" maxLength={200} defaultValue={company?.website ?? ""} /></label>
            <label>Location<input name="location" maxLength={160} defaultValue={company?.location ?? ""} /></label>
          </div>
          <div className="ws-btn-row"><Button type="submit">Save</Button></div>
        </form>
      </section>

      {company && <section className="panel">
        <h2>Team</h2>
        {members.length ? <ul>{members.map((m) => (
          <li key={m.member}>{oneOf(m.profiles)?.full_name ?? m.member.slice(0, 8)} · {m.company_role}
            {" "}<form style={{ display: "inline" }} action={removeMember}><input type="hidden" name="member" value={m.member} /><button className="text-link" type="submit">×</button></form>
          </li>))}</ul> : <p>No teammates yet.</p>}
        <form className="form inline" action={inviteMember} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end", flexWrap: "wrap" }}>
          <label>Invite by email<input name="email" type="email" required maxLength={200} placeholder="teammate@company.com" /></label>
          <label>Role<select name="company_role" defaultValue="recruiter"><option value="admin">Admin</option><option value="recruiter">Recruiter</option><option value="viewer">Viewer</option></select></label>
          <Button type="submit" className="ghost">Invite</Button>
        </form>
        <p style={{ fontSize: "0.8rem", color: "var(--ws-muted)" }}>The teammate must already have an account.</p>
      </section>}

      <section className="panel scroll">
        <h2>Your roles</h2>
        {reqs.length === 0 && jobs.length === 0 ? <p>No roles yet. <Link className="text-link" href="/employer/post">Post your first role</Link>.</p> : (
          <table>
            <thead><tr><th>Role</th><th>Stage</th><th>Openings</th></tr></thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={`j${j.id}`}>
                  <td>{j.title as string}</td>
                  <td><span className={`pill ${JOB_PILL[j.status as string] || "new"}`}>{String(j.status).replace("_", " ")}</span></td>
                  <td>{(j.openings as number) ?? 0}</td>
                </tr>
              ))}
              {reqs.filter((r) => r.status === "pending" || r.status === "rejected").map((r) => (
                <tr key={`r${r.id}`}>
                  <td>{r.title as string}</td>
                  <td><span className={`pill ${REQ_PILL[r.status as string] || "new"}`}>request: {r.status as string}</span></td>
                  <td>—</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
