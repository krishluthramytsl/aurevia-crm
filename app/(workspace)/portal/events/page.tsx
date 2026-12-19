import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { registerForEvent } from "./actions";

type EventRow = {
  id: string;
  title: string;
  event_type: string;
  starts_at: string;
  venue: string | null;
  link: string | null;
  roles: string | null;
  openings: number | null;
};
type Registration = { event_id: string; status: string };

const TYPE_LABEL: Record<string, string> = {
  walk_in: "Walk-in drive",
  campus: "Campus drive",
  virtual: "Virtual event",
  hiring_day: "Hiring day",
  open_house: "Open house",
};
const REG_LABEL: Record<string, string> = {
  registered: "You're registered",
  arrived: "Attended",
  no_show: "Marked no-show",
};

export default async function PortalEvents({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const nowIso = new Date().toISOString();
  const [{ data: eventRows, error: eventError }, { data: regRows, error: regError }] = await Promise.all([
    db
      .from("events")
      .select("id,title,event_type,starts_at,venue,link,roles,openings")
      .eq("published", true)
      .gte("starts_at", nowIso)
      .order("starts_at", { ascending: true })
      .limit(100),
    db.from("event_registrations").select("event_id,status"),
  ]);
  if (eventError || regError) return <div className="notice err" role="alert">Events could not be loaded. Check database setup and permissions.</div>;
  const events = (eventRows as EventRow[]) ?? [];
  const regs = (regRows as Registration[]) ?? [];
  const regOf = new Map(regs.map((r) => [r.event_id, r.status]));

  return (
    <>
      <h1>Events</h1>
      <p>Hiring events and job fairs you can join. Register to let the team know you'll attend.</p>
      {status === "registered" && <div className="notice ok" role="status">You're registered. See you there!</div>}
      {status === "error" && <div className="notice err" role="alert">Could not register. Try again.</div>}

      {events.length ? (
        events.map((e) => {
          const regStatus = regOf.get(e.id);
          return (
            <section className="panel" key={e.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                <h2 style={{ margin: 0 }}>{e.title}</h2>
                {regStatus && <span className={`pill ${regStatus}`}>{REG_LABEL[regStatus] || regStatus}</span>}
              </div>
              <div style={{ marginTop: "0.6rem", display: "grid", gap: "0.2rem" }}>
                <span><strong>Type:</strong> {TYPE_LABEL[e.event_type] || e.event_type}</span>
                <span><strong>When:</strong> {new Date(e.starts_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST</span>
                {e.venue && <span><strong>Venue:</strong> {e.venue}</span>}
                {e.link && /^https?:\/\//i.test(e.link) && <a className="text-link" href={e.link} target="_blank" rel="noopener noreferrer">Open event link</a>}
                {e.roles && <span><strong>Roles:</strong> {e.roles}</span>}
                {e.openings != null && <span><strong>Openings:</strong> {e.openings}</span>}
              </div>
              {!regStatus && (
                <div style={{ marginTop: "0.8rem" }}>
                  <form action={registerForEvent}>
                    <input type="hidden" name="event" value={e.id} />
                    <SubmitButton pendingLabel="Registering…">Register</SubmitButton>
                  </form>
                </div>
              )}
            </section>
          );
        })
      ) : (
        <div className="panel"><p>No upcoming events right now. Check back soon.</p></div>
      )}
    </>
  );
}
