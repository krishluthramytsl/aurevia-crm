import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import { addTerm, toggleTerm, renameTerm, setSynonyms, mergeTerm } from "./actions";

type Term = { id: string; kind: string; name: string; active: boolean; synonyms: string[] | null; parent_id: string | null };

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
    .select("id,kind,name,active,synonyms,parent_id")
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
      {status === "merged" && <div className="notice ok" role="status">Terms merged.</div>}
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
            <label>Parent (optional)<select name="parent" defaultValue="">
              <option value="">— top level —</option>
              {byKind(k.key).filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select></label>
            <SubmitButton pendingLabel="Adding…">Add</SubmitButton>
          </form>
          <div style={{ marginTop: "0.8rem" }}>
            {byKind(k.key).map((t) => (
              <details key={t.id} style={{ borderTop: "1px solid var(--border-strong)", padding: "0.5rem 0" }}>
                <summary style={{ cursor: "pointer" }}>
                  {t.name}{t.active ? "" : " (off)"}
                  {t.synonyms?.length ? <span style={{ color: "var(--ws-muted)", fontSize: "0.85rem" }}> — aka {t.synonyms.join(", ")}</span> : null}
                </summary>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.5rem", alignItems: "flex-end" }}>
                  <form action={toggleTerm}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="active" value={t.active ? "false" : "true"} />
                    <Button type="submit" className="ghost">{t.active ? "Deactivate" : "Activate"}</Button>
                  </form>
                  <form action={renameTerm} className="form inline" style={{ gap: "0.3rem" }}>
                    <input type="hidden" name="id" value={t.id} />
                    <input name="name" defaultValue={t.name} maxLength={120} aria-label="Rename" />
                    <Button type="submit" className="ghost">Rename</Button>
                  </form>
                  <form action={setSynonyms} className="form inline" style={{ gap: "0.3rem" }}>
                    <input type="hidden" name="id" value={t.id} />
                    <input name="synonyms" defaultValue={(t.synonyms ?? []).join(", ")} maxLength={1000} placeholder="synonyms, comma-separated" aria-label="Synonyms" style={{ width: "14rem" }} />
                    <Button type="submit" className="ghost">Save synonyms</Button>
                  </form>
                  <form action={mergeTerm} className="form inline" style={{ gap: "0.3rem" }}>
                    <input type="hidden" name="from" value={t.id} />
                    <select name="into" defaultValue="" aria-label="Merge into">
                      <option value="" disabled>Merge into…</option>
                      {byKind(k.key).filter((o) => o.id !== t.id && o.active).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <Button type="submit" className="ghost">Merge</Button>
                  </form>
                </div>
              </details>
            ))}
            {!byKind(k.key).length && <p style={{ color: "var(--ws-muted)", margin: 0 }}>None yet.</p>}
          </div>
        </section>
      ))}
    </>
  );
}
