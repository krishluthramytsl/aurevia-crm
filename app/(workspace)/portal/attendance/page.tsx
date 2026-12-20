import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { markAttendance } from "./actions";

type Row = { day: string; status: string };

const OPTIONS: { value: string; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "wfh", label: "Work from home" },
  { value: "leave", label: "On leave" },
  { value: "absent", label: "Absent" },
];

export default async function Attendance({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await db
    .from("attendance")
    .select("day,status")
    .eq("profile_id", profile.id)
    .order("day", { ascending: false })
    .limit(30);
  const rows = (data as Row[]) ?? [];
  const todayRow = rows.find((r) => r.day === today);

  return (
    <>
      <h1>Attendance</h1>
      <p>Mark your status for today. You can update it any time before midnight.</p>
      {status === "marked" && <div className="notice ok" role="status">Attendance saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Today — {new Date().toLocaleDateString()}</h2>
        {todayRow && <p>Current: <span className="pill">{todayRow.status.replace("wfh", "work from home")}</span></p>}
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {OPTIONS.map((o) => (
            <form key={o.value} action={markAttendance}>
              <input type="hidden" name="status" value={o.value} />
              <SubmitButton pendingLabel="…">{o.label}</SubmitButton>
            </form>
          ))}
        </div>
      </section>

      <section className="panel scroll">
        <h2>Last 30 records</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Day</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}><td>{new Date(r.day).toLocaleDateString()}</td><td><span className="pill">{r.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No records yet.</p>
        )}
      </section>
    </>
  );
}
