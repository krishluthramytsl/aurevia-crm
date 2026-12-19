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
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const { data } = await db
    .from("offers")
    .select("id,title,compensation,location,start_date,details,status,expires_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const offers = (data as Offer[]) ?? [];

  return (
    <>
      <h1>My Offers</h1>
      <p>Review and respond to offers from your advisor.</p>
      {status === "accepted" && <div className="notice ok" role="status">Offer accepted. Congratulations!</div>}
      {status === "declined" && <div className="notice" role="status">Offer declined.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not record your response. Try again.</div>}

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
