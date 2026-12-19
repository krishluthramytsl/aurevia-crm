import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { submitSalary } from "./actions";
import { inr, lpa } from "@/lib/format";

type Row = { role_title: string; company: string | null; city: string | null; ctc: number; experience_years: number | null };

function money(n: number) {
  return `${inr(n)} (${lpa(n)})`;
}

export default async function Salaries({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("salary_reports")
    .select("role_title,company,city,ctc,experience_years")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(300);
  const rows = (data as Row[]) ?? [];

  // Aggregate by role title.
  const byRole = new Map<string, number[]>();
  for (const r of rows) {
    const k = r.role_title;
    if (!byRole.has(k)) byRole.set(k, []);
    byRole.get(k)!.push(Number(r.ctc));
  }
  const aggregates = [...byRole.entries()]
    .map(([role, vals]) => {
      const sorted = [...vals].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      return { role, count: vals.length, median, min: sorted[0], max: sorted[sorted.length - 1] };
    })
    .sort((a, b) => b.count - a.count);

  return (
    <>
      <h1>Salary insights</h1>
      <p>See what people earn and add your own data point (reviewed before it appears).</p>
      {status === "sent" && <div className="notice ok" role="status">Thanks! Your submission is awaiting review.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit. Check the amount and try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Add a data point</h2>
        <form className="form" action={submitSalary}>
          <div className="form two">
            <label>Role / title<input name="role_title" required maxLength={160} /></label>
            <label>Company<input name="company" maxLength={160} /></label>
            <label>City<input name="city" maxLength={120} /></label>
            <label>Annual CTC (₹)<input type="number" name="ctc" required min={0} step={1000} /></label>
            <label>Experience (years)<input type="number" name="experience_years" min={0} max={60} step={0.5} /></label>
          </div>
          <div><SubmitButton pendingLabel="Sending…">Submit</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>By role (published)</h2>
        {aggregates.length ? (
          <table>
            <thead><tr><th>Role</th><th>Data points</th><th>Median</th><th>Range</th></tr></thead>
            <tbody>
              {aggregates.map((a) => (
                <tr key={a.role}>
                  <td>{a.role}</td>
                  <td>{a.count}</td>
                  <td>{money(a.median)}</td>
                  <td>{money(a.min)} – {money(a.max)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No published data yet. Be the first to contribute.</p>
        )}
      </section>
    </>
  );
}
