import { requireRole } from "@/lib/access";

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

export default async function MyInterviews() {
  const { db } = await requireRole(["user"]);
  const { data } = await db
    .from("interviews")
    .select("id,title,mode,scheduled_at,location,status")
    .order("scheduled_at", { ascending: false })
    .limit(100);
  const rows = (data as Interview[]) ?? [];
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
    </section>
  );

  return (
    <>
      <h1>My Interviews</h1>
      <p>Your scheduled interviews and past outcomes.</p>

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
