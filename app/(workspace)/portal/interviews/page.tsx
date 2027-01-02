import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { chooseSlot } from "./actions";

type Slot = { id: string; interview_id: string; slot_at: string; chosen: boolean };
type Interview = {
  id: string;
  title: string;
  mode: string;
  scheduled_at: string;
  location: string | null;
  status: string;
};

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No show",
};

export default async function MyInterviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db, profile }, sp] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("interviews")
    .select("id,title,mode,scheduled_at,location,status")
    .eq("candidate_id",profile.id)
    .order("scheduled_at", { ascending: false })
    .limit(100);
  const rows = (data as Interview[]) ?? [];
  const ids = rows.map((r) => r.id);
  const slotsBy = new Map<string, Slot[]>();
  if (ids.length) {
    const { data: slotData } = await db.from("interview_slots").select("id,interview_id,slot_at,chosen").in("interview_id", ids).order("slot_at");
    for (const s of ((slotData as Slot[]) ?? [])) (slotsBy.get(s.interview_id) ?? slotsBy.set(s.interview_id, []).get(s.interview_id)!).push(s);
  }
  const now = Date.now();
  const upcoming = rows.filter((r) => r.status === "scheduled" && new Date(r.scheduled_at).getTime() >= now);
  const past = rows.filter((r) => !(r.status === "scheduled" && new Date(r.scheduled_at).getTime() >= now));

  const Card = ({ i }: { i: Interview }) => (
    <section className="panel" key={i.id}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
        <h2 style={{ margin: 0 }}>{i.title}</h2>
        <span className={`pill ${i.status}`}>{STATUS_LABEL[i.status] || i.status}</span>
      </div>
      <p style={{ margin: "0.6rem 0 0" }}>
        <strong>{new Date(i.scheduled_at).toLocaleString()}</strong> · {i.mode}
      </p>
      {i.location && <p style={{ margin: "0.3rem 0 0" }}>{/^https?:\/\//.test(i.location) ? <a href={i.location} target="_blank" rel="noreferrer">Join / details</a> : i.location}</p>}
      {i.status==="scheduled" && Date.parse(i.scheduled_at)>=now &&
        <a className="text-link" href={"/portal/interviews/calendar?id="+i.id} download>Download calendar event (.ics)</a>}
      {(() => {
        const slots = slotsBy.get(i.id) ?? [];
        if (!slots.length) return null;
        const chosen = slots.find((s) => s.chosen);
        if (chosen) return <p style={{ margin: "0.5rem 0 0", color: "var(--ws-muted)" }}>You picked {new Date(chosen.slot_at).toLocaleString()}.</p>;
        return (
          <div style={{ marginTop: "0.6rem" }}>
            <strong style={{ fontSize: "0.9rem" }}>Pick a time:</strong>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.3rem" }}>
              {slots.map((s) => (
                <form action={chooseSlot} key={s.id}>
                  <input type="hidden" name="slot_id" value={s.id} />
                  <SubmitButton className="ghost" pendingLabel="…">{new Date(s.slot_at).toLocaleString()}</SubmitButton>
                </form>
              ))}
            </div>
          </div>
        );
      })()}
    </section>
  );

  return (
    <>
      <h1>My Interviews</h1>
      <p>Your scheduled interviews and past outcomes.</p>
      {sp.status === "chosen" && <div className="notice ok" role="status">Time confirmed. See you then.</div>}
      {sp.status === "error" && <div className="notice err" role="alert">Could not confirm that slot.</div>}

      <h2 style={{ marginTop: "1.4rem" }}>Upcoming</h2>
      {upcoming.length ? upcoming.map((i) => <Card i={i} key={i.id} />) : <div className="panel"><p>No upcoming interviews.</p></div>}

      {past.length > 0 && (
        <>
          <h2 style={{ marginTop: "1.8rem" }}>Past</h2>
          {past.map((i) => <Card i={i} key={i.id} />)}
        </>
      )}
    </>
  );
}
