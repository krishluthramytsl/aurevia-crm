import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { respondToOffer } from "../actions";

type Offer = {
  id: string;
  title: string;
  compensation: string | null;
  location: string | null;
  start_date: string | null;
  details: string | null;
  status: string;
  expires_at: string | null;
};

const STATUS_LABEL: Record<string, string> = {
  sent: "Awaiting your response",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

export default async function MyOffers({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const { data, error } = await db
    .from("offers")
    .select("id,title,compensation,location,start_date,details,status,expires_at")
    .eq("candidate_id",profile.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return <p role="alert">Offers unavailable. Please retry.</p>;
  const today = new Date().toISOString().slice(0,10);
  const offers = ((data as Offer[]) ?? []).map(o =>
    o.status==="sent" && o.expires_at && o.expires_at<today ? {...o,status:"expired"} : o);
  const current = offers.filter(o=>o.status==="sent" || o.status==="accepted");
  const fields = {compensation:"Compensation",location:"Location",start_date:"Start date",expires_at:"Respond by"} as const;

  return (
    <>
      <h1>My Offers</h1>
      <p>Review and respond to offers from your advisor.</p>
      {status === "accepted" && <div className="notice ok" role="status">Offer accepted. Congratulations!</div>}
      {status === "declined" && <div className="notice" role="status">Offer declined.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not record your response. Try again.</div>}

      {current.length>1 && <section className="panel scroll">
        <h2>Compare current offers</h2>
        <table>
          <thead><tr><th scope="col">Terms</th>{current.map(o=>
            <th scope="col" key={o.id}>{o.title}<br/>{STATUS_LABEL[o.status]}</th>)}</tr></thead>
          <tbody>{(Object.keys(fields) as (keyof typeof fields)[]).map(key=>
            <tr key={key}><th scope="row">{fields[key]}</th>
              {current.map(o=><td key={o.id}>{o[key] || "Not specified"}</td>)}</tr>)}</tbody>
        </table>
      </section>}
      {offers.length ? (
        offers.map((o) => (
          <section className="panel" key={o.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
              <h2 style={{ margin: 0 }}>{o.title}</h2>
              <span className={`pill ${o.status}`}>{STATUS_LABEL[o.status] || o.status}</span>
            </div>
            <div style={{ marginTop: "0.6rem", display: "grid", gap: "0.2rem" }}>
              {o.compensation && <span><strong>Compensation:</strong> {o.compensation}</span>}
              {o.location && <span><strong>Location:</strong> {o.location}</span>}
              {o.start_date && <span><strong>Start date:</strong> {new Date(o.start_date).toLocaleDateString()}</span>}
              {o.expires_at && <span><strong>Respond by:</strong> {new Date(o.expires_at).toLocaleDateString()}</span>}
            </div>
            {o.details && <p style={{ marginTop: "0.6rem", whiteSpace: "pre-wrap" }}>{o.details}</p>}
            {o.status === "sent" && (
              <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.8rem", flexWrap: "wrap", alignItems: "flex-start" }}>
                <form action={respondToOffer}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="decision" value="accepted" />
                  <SubmitButton pendingLabel="…">Accept offer</SubmitButton>
                </form>
                <form action={respondToOffer} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-start" }}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="decision" value="declined" />
                  <input name="reason" maxLength={1000} placeholder="Reason (optional)" aria-label="Decline reason" />
                  <SubmitButton className="ghost" pendingLabel="…">Decline</SubmitButton>
                </form>
              </div>
            )}
          </section>
        ))
      ) : (
        <div className="panel"><p>No offers yet.</p></div>
      )}
    </>
  );
}
