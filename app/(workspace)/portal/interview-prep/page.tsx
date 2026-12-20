import { requireRole } from "@/lib/access";

type Interview = { id: string; title: string; mode: string; scheduled_at: string; location: string | null };

const TIPS = [
  "Research the company and the role. Note two questions to ask them.",
  "Re-read the job description; map your experience to each requirement.",
  "Test your camera, mic and internet 10 minutes early for video calls.",
  "Prepare STAR stories (Situation, Task, Action, Result) for common questions.",
  "Keep your CV and a notepad within reach. Dress as you would on-site.",
  "Follow up with a short thank-you message within 24 hours.",
];

export default async function InterviewPrep() {
  const { db } = await requireRole(["user"]);
  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("interviews")
    .select("id,title,mode,scheduled_at,location")
    .gte("scheduled_at", nowIso)
    .order("scheduled_at", { ascending: true })
    .limit(20);
  const upcoming = (data as Interview[]) ?? [];

  return (
    <>
      <h1>Interview prep</h1>
      <p>Get ready for your interviews. Tips below, your upcoming interviews on the right.</p>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Upcoming interviews</h2>
        {upcoming.length ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {upcoming.map((iv) => (
              <li key={iv.id} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                <span><strong>{iv.title}</strong> <span className="pill">{iv.mode}</span></span>
                <span style={{ color: "var(--ws-muted)" }}>{new Date(iv.scheduled_at).toLocaleString()}{iv.location ? ` · ${iv.location}` : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No upcoming interviews. The tips below still help you prepare.</p>
        )}
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Preparation checklist</h2>
        <ol style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          {TIPS.map((t) => <li key={t}>{t}</li>)}
        </ol>
      </section>
    </>
  );
}
