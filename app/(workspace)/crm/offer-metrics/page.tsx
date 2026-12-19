import { requireRole } from "@/lib/access";

type Offer = { status: string; created_at: string; responded_at: string | null };

export default async function OfferMetrics() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("offers").select("status,created_at,responded_at").limit(5000);
  const rows = (data as Offer[]) ?? [];

  const count = (s: string) => rows.filter((o) => o.status === s).length;
  const sent = count("sent");
  const accepted = count("accepted");
  const declined = count("declined");
  const expired = count("expired");
  const decided = accepted + declined;
  const acceptRate = decided ? Math.round((accepted / decided) * 100) : 0;

  const responded = rows.filter((o) => o.responded_at);
  const avgDays = responded.length
    ? (
        responded.reduce((s, o) => s + (new Date(o.responded_at as string).getTime() - new Date(o.created_at).getTime()), 0) /
        responded.length /
        (24 * 60 * 60 * 1000)
      ).toFixed(1)
    : "—";

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Offer metrics</h1>
          <p>Offer outcomes and acceptance rate.</p>
        </div>
      </div>
      <div className="metric-grid">
        <div className="metric"><p className="label">Total offers</p><p className="value">{rows.length}</p></div>
        <div className="metric"><p className="label">Awaiting response</p><p className="value">{sent}</p></div>
        <div className="metric"><p className="label">Accepted</p><p className="value">{accepted}</p></div>
        <div className="metric"><p className="label">Declined</p><p className="value">{declined}</p></div>
        <div className="metric"><p className="label">Expired</p><p className="value">{expired}</p></div>
        <div className="metric"><p className="label">Acceptance rate</p><p className="value">{acceptRate}%</p></div>
        <div className="metric"><p className="label">Avg response (days)</p><p className="value">{avgDays}</p></div>
      </div>
    </>
  );
}
