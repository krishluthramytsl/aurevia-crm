import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { importCandidates } from "./actions";

export default async function BulkImport({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; n?: string; skipped?: string }>;
}) {
  const [, { status, n, skipped }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Bulk candidate import</h1>
          <p>Paste CSV to add many candidates at once — good for campus and fresher drives.</p>
        </div>
      </div>

      {status === "ok" && <div className="notice ok" role="status">Imported {n} candidate(s){Number(skipped) > 0 ? `, skipped ${skipped} row(s) with no name` : ""}.</div>}
      {status === "empty" && <div className="notice err" role="alert">Paste some CSV first.</div>}
      {status === "none" && <div className="notice err" role="alert">No valid rows found. First line must be a header with a <code>name</code> column.</div>}
      {status === "toomany" && <div className="notice err" role="alert">Too many rows — import up to 500 at a time.</div>}
      {status === "error" && <div className="notice err" role="alert">Import failed. Check the data and try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Paste CSV</h2>
        <p style={{ fontSize: "0.85rem", color: "var(--ws-muted)" }}>
          Columns recognised: <code>name</code> (required), <code>email</code>, <code>contact</code>/<code>phone</code>, <code>domain</code>/<code>skills</code>, <code>visa</code>. Quote fields that contain commas.
        </p>
        <form className="form" action={importCandidates}>
          <label>
            CSV
            <textarea name="csv" rows={12} required placeholder={"name,email,phone,skills,visa\nAsha Rao,asha@example.com,9876543210,Java,Citizen"} style={{ fontFamily: "monospace" }} />
          </label>
          <div><SubmitButton pendingLabel="Importing…">Import candidates</SubmitButton></div>
        </form>
      </section>
    </>
  );
}
