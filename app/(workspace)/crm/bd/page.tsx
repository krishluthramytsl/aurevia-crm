import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { setBdStage } from "../clients/actions";

type Client = { id: string; name: string; status: string; bd_stage: string; bd_next_action: string | null };

const STAGES = ["lead", "contacted", "pitched", "negotiation", "won", "lost"] as const;
const OPEN_STAGES = ["lead", "contacted", "pitched", "negotiation"] as const;

export default async function BdPipeline({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("clients")
    .select("id,name,status,bd_stage,bd_next_action")
    .order("bd_next_action", { ascending: true, nullsFirst: false })
    .limit(2000);
  const clients = (data as Client[]) ?? [];
  const byStage = (s: string) => clients.filter((c) => c.bd_stage === s);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>BD pipeline</h1>
          <p>Business development — move prospect clients from lead to won. Winning a client marks it active.</p>
        </div>
      </div>
      {status === "moved" && <div className="notice ok" role="status">Stage updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <div className="metric-grid">
        {OPEN_STAGES.map((s) => (
          <div className="metric" key={s}><p className="label">{s}</p><p className="value">{byStage(s).length}</p></div>
        ))}
        <div className="metric"><p className="label">won</p><p className="value">{byStage("won").length}</p></div>
      </div>

      {STAGES.map((s) => {
        const rows = byStage(s);
        if (!rows.length) return null;
        return (
          <section className="panel scroll" key={s}>
            <h2 style={{ marginTop: 0, textTransform: "capitalize" }}>{s} ({rows.length})</h2>
            <table>
              <thead><tr><th>Client</th><th>Next action</th><th>Move to</th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const overdue = c.bd_next_action && c.bd_next_action < today && !["won", "lost"].includes(c.bd_stage);
                  return (
                    <tr key={c.id}>
                      <td><Link href={`/crm/clients/${c.id}`}>{c.name}</Link></td>
                      <td>{c.bd_next_action ? <span style={overdue ? { color: "var(--danger,#c0392b)", fontWeight: 600 } : undefined}>{c.bd_next_action}{overdue ? " (overdue)" : ""}</span> : "—"}</td>
                      <td>
                        <form action={setBdStage} style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                          <input type="hidden" name="client_id" value={c.id} />
                          <select name="stage" defaultValue={c.bd_stage} aria-label="Stage">
                            {STAGES.map((x) => <option key={x} value={x}>{x}</option>)}
                          </select>
                          <input type="date" name="next" defaultValue={c.bd_next_action ?? ""} aria-label="Next action date" />
                          <Button type="submit" className="ghost">Save</Button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}
    </>
  );
}
