import { requireRole } from "@/lib/access";

type Referral = { referrer: string; status: string };

export default async function ReferralMetrics() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("referrals").select("referrer,status").limit(5000);
  const rows = (data as Referral[]) ?? [];

  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const joined = count("joined");
  const converted = rows.length ? Math.round((joined / rows.length) * 100) : 0;

  const byReferrer = new Map<string, { total: number; joined: number }>();
  for (const r of rows) {
    const e = byReferrer.get(r.referrer) ?? { total: 0, joined: 0 };
    e.total += 1;
    if (r.status === "joined") e.joined += 1;
    byReferrer.set(r.referrer, e);
  }
  const leaders = [...byReferrer.values()].sort((a, b) => b.joined - a.joined || b.total - a.total).slice(0, 20);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Referral metrics</h1>
          <p>Referral volume, conversion and top referrers.</p>
        </div>
      </div>
      <div className="metric-grid">
        <div className="metric"><p className="label">Total referrals</p><p className="value">{rows.length}</p></div>
        <div className="metric"><p className="label">New</p><p className="value">{count("new")}</p></div>
        <div className="metric"><p className="label">Invited</p><p className="value">{count("invited")}</p></div>
        <div className="metric"><p className="label">Joined</p><p className="value">{joined}</p></div>
        <div className="metric"><p className="label">Conversion</p><p className="value">{converted}%</p></div>
        <div className="metric"><p className="label">Active referrers</p><p className="value">{byReferrer.size}</p></div>
      </div>
      <section className="panel scroll">
        <h2>Top referrers</h2>
        {leaders.length ? (
          <table>
            <thead><tr><th>#</th><th>Referrals</th><th>Joined</th></tr></thead>
            <tbody>
              {leaders.map((l, i) => (
                <tr key={i}><td>{i + 1}</td><td>{l.total}</td><td>{l.joined}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No referrals yet.</p>
        )}
      </section>
    </>
  );
}
