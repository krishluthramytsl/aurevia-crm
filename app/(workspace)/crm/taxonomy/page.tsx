import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { addTerm, toggleTerm } from "./actions";

type Term = { id: string; kind: string; name: string; active: boolean };

const KINDS: { key: string; label: string }[] = [
  { key: "role_family", label: "Role families" },
  { key: "skill", label: "Skills" },
  { key: "city", label: "Cities" },
  { key: "industry", label: "Industries" },
];

export default async function Taxonomy({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("taxonomy_terms")
    .select("id,kind,name,active")
    .order("name", { ascending: true })
    .limit(2000);
  const terms = (data as Term[]) ?? [];
  const byKind = (k: string) => terms.filter((t) => t.kind === k);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Taxonomy</h1>
          <p>Controlled lists for role families, skills, cities and industries.</p>
        </div>
      </div>
      {status === "added" && <div className="notice ok" role="status">Term added.</div>}
      {status === "moved" && <div className="notice ok" role="status">Updated.</div>}
      {status === "dupe" && <div className="notice err" role="alert">That term already exists.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <div className="metric-grid">
        {KINDS.map((k) => (
          <div className="metric" key={k.key}>
            <p className="label">{k.label}</p>
            <p className="value">{byKind(k.key).length}</p>
          </div>
        ))}
      </div>

      {KINDS.map((k) => (
        <section className="panel" key={k.key}>
          <h2 style={{ marginTop: 0 }}>{k.label}</h2>
          <form className="form" action={addTerm} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "flex-end" }}>
            <input type="hidden" name="kind" value={k.key} />
            <label style={{ flex: 1, minWidth: 220 }}>Add a term<input name="name" required maxLength={120} /></label>
            <SubmitButton pendingLabel="Adding…">Add</SubmitButton>
          </form>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.8rem" }}>
            {byKind(k.key).map((t) => (
              <form key={t.id} action={toggleTerm}>
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="active" value={t.active ? "false" : "true"} />
                <button type="submit" className={`pill ${t.active ? "active" : ""}`} title={t.active ? "Click to deactivate" : "Click to activate"}>
                  {t.name}{t.active ? "" : " (off)"}
                </button>
              </form>
            ))}
            {!byKind(k.key).length && <p style={{ color: "var(--ws-muted)", margin: 0 }}>None yet.</p>}
          </div>
        </section>
      ))}
    </>
  );
}
