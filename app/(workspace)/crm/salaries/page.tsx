import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { moderateSalary } from "./actions";

type Row = {
  id: string;
  role_title: string;
  company: string | null;
  city: string | null;
  ctc: number;
  experience_years: number | null;
  status: string;
};

const FILTERS = ["pending", "published", "rejected", "all"] as const;

export default async function SalariesModeration({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const filter = status && FILTERS.includes(status as never) ? status : "pending";

  let query = db
    .from("salary_reports")
    .select("id,role_title,company,city,ctc,experience_years,status")
    .order("created_at", { ascending: false })
    .limit(300);
  if (filter !== "all") query = query.eq("status", filter);
  const { data } = await query;
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Salary moderation</h1>
          <p>Review candidate-submitted pay data before it is published.</p>
        </div>
      </div>
      {status === "moved" && <div className="notice ok" role="status">Updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
        {FILTERS.map((f) => (
          <a key={f} href={`/crm/salaries?status=${f}`} className={`pill ${f === filter ? "active" : ""}`}>{f}</a>
        ))}
      </div>

      <div className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Role</th><th>Company</th><th>City</th><th>CTC</th><th>Exp</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.role_title}</td>
                  <td>{r.company || "—"}</td>
                  <td>{r.city || "—"}</td>
                  <td>₹{Number(r.ctc).toLocaleString("en-IN")}</td>
                  <td>{r.experience_years ?? "—"}</td>
                  <td><span className={`pill ${r.status}`}>{r.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                      {r.status !== "published" && (
                        <form action={moderateSalary}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="published" />
                          <SubmitButton className="ghost" pendingLabel="…">Publish</SubmitButton>
                        </form>
                      )}
                      {r.status !== "rejected" && (
                        <form action={moderateSalary}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="rejected" />
                          <SubmitButton className="ghost" pendingLabel="…">Reject</SubmitButton>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Nothing in this view.</p>
        )}
      </div>
    </>
  );
}
