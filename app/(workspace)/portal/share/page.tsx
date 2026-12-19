import { requireRole } from "@/lib/access";

type Doc = { id: string; file_url: string; created_at: string };

const WEEK = 60 * 60 * 24 * 7;

function baseName(path: string) {
  const clean = path.split("?")[0];
  const parts = clean.split("/");
  return parts[parts.length - 1] || clean;
}

export default async function ShareDocs() {
  const { db } = await requireRole(["user"]);
  const { data } = await db
    .from("candidate_documents")
    .select("id,file_url,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const docs = (data as Doc[]) ?? [];

  // Build a 7-day signed link for each stored document (skip ones already full URLs).
  const links = await Promise.all(
    docs.map(async (d) => {
      if (/^https?:\/\//.test(d.file_url)) return { id: d.id, name: baseName(d.file_url), url: d.file_url };
      const { data: signed } = await db.storage.from("documents").createSignedUrl(d.file_url, WEEK);
      return { id: d.id, name: baseName(d.file_url), url: signed?.signedUrl ?? null };
    })
  );

  return (
    <>
      <h1>Share documents</h1>
      <p>Create a link to share a document. Links expire after 7 days.</p>

      <section className="panel">
        {links.length ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.8rem" }}>
            {links.map((l) => (
              <li key={l.id} style={{ borderBottom: "1px solid var(--ws-border, #eee)", paddingBottom: "0.8rem" }}>
                <div style={{ fontWeight: 600 }}>{l.name}</div>
                {l.url ? (
                  <input
                    readOnly
                    defaultValue={l.url}
                    style={{ width: "100%", marginTop: "0.4rem", fontSize: "0.8rem" }}
                    aria-label={`Share link for ${l.name}`}
                  />
                ) : (
                  <span style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>Link unavailable.</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>No documents yet. Upload one from Documents first.</p>
        )}
      </section>
    </>
  );
}
