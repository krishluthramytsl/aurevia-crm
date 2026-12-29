import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createRequest, decideRequest } from "./actions";

type Client = { id: string; name: string };
type Request = {
  id: string;
  client_id: string | null;
  title: string;
  openings: number;
  employment_type: string;
  status: string;
  created_at: string;
  seniority: string | null;
  work_mode: string | null;
  must_haves: string | null;
  nice_to_haves: string | null;
  target_budget: string | null;
};

export default async function JobRequests({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: cl }, { data: rq }] = await Promise.all([
    db.from("clients").select("id,name").order("name", { ascending: true }).limit(500),
    db.from("job_requests").select("id,client_id,title,openings,employment_type,status,created_at,seniority,work_mode,must_haves,nice_to_haves,target_budget").order("status", { ascending: true }).order("created_at", { ascending: false }).limit(500),
  ]);
  const clients = (cl as Client[]) ?? [];
  const requests = (rq as Request[]) ?? [];
  const clientName = new Map(clients.map((c) => [c.id, c.name]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Job requests</h1>
          <p>Raise a hiring need, approve it to publish a job order.</p>
        </div>
      </div>
      {status === "created" && <div className="notice ok" role="status">Request raised.</div>}
      {status === "decided" && <div className="notice ok" role="status">Decision saved.</div>}
      {status === "decideerror" && <div className="notice err" role="alert">Could not decide — approving needs a client set.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New request</h2>
        <form className="form" action={createRequest}>
          <div className="form two">
            <label>Client
              <select name="client_id" defaultValue="">
                <option value="">Unassigned</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Title<input name="title" required maxLength={200} /></label>
            <label>Openings<input type="number" name="openings" min={1} max={9999} defaultValue={1} /></label>
            <label>Type
              <select name="employment_type" defaultValue="fulltime">
                <option value="fulltime">Full-time</option>
                <option value="contract">Contract</option>
                <option value="contract_to_hire">Contract-to-hire</option>
              </select>
            </label>
          </div>
          <div className="form two">
            <label>Seniority<input name="seniority" maxLength={60} placeholder="e.g. Senior, Lead" /></label>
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
          <label>Must-haves<textarea name="must_haves" rows={2} maxLength={2000} placeholder="Non-negotiable skills / criteria" /></label>
          <label>Nice-to-haves<textarea name="nice_to_haves" rows={2} maxLength={2000} /></label>
          <label>Description<textarea name="description" rows={3} maxLength={8000} /></label>
          <div><SubmitButton pendingLabel="Saving…">Raise request</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Requests</h2>
        {requests.length ? (
          <table>
            <thead><tr><th>Title</th><th>Client</th><th>Openings</th><th>Brief</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>{r.title}</td>
                  <td>{r.client_id ? clientName.get(r.client_id) || "—" : <span style={{ color: "var(--ws-muted)" }}>unassigned</span>}</td>
                  <td>{r.openings}</td>
                  <td>
                    {(r.seniority || r.work_mode || r.must_haves || r.nice_to_haves || r.target_budget) ? (
                      <details>
                        <summary style={{ cursor: "pointer" }}>{[r.seniority, r.work_mode].filter(Boolean).join(" · ") || "View"}</summary>
                        <div style={{ fontSize: "0.85rem", opacity: 0.9, marginTop: "0.4rem" }}>
                          {r.target_budget && <p>Budget: {r.target_budget}</p>}
                          {r.must_haves && <p>Must: {r.must_haves}</p>}
                          {r.nice_to_haves && <p>Nice: {r.nice_to_haves}</p>}
                        </div>
                      </details>
                    ) : <span style={{ color: "var(--ws-muted)" }}>—</span>}
                  </td>
                  <td><span className={`pill ${r.status}`}>{r.status}</span></td>
                  <td style={{ display: "flex", gap: "0.3rem" }}>
                    {r.status === "pending" ? (
                      <>
                        <form action={decideRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="approve" value="true" />
                          <SubmitButton pendingLabel="…">Approve &amp; publish</SubmitButton>
                        </form>
                        <form action={decideRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="approve" value="false" />
                          <SubmitButton pendingLabel="…">Reject</SubmitButton>
                        </form>
                      </>
                    ) : (
                      <span style={{ color: "var(--ws-muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No requests yet.</p>
        )}
      </section>
    </>
  );
}
