import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { addDocument } from "../actions";

const TYPE_LABEL: Record<string, string> = {
  resume: "Résumé",
  visa: "Visa / work authorization",
  id: "ID",
  offer: "Offer letter",
  other: "Other",
};

export default async function MyDocuments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);

  const { data } = await db
    .from("candidate_documents")
    .select("id,doc_type,file_name,file_url,created_at")
    .eq("owner_profile", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = data ?? [];

  return (
    <>
      <h1>My Documents</h1>
      <p>Share links to your résumé, work-authorization and other documents with your advisor.</p>

      {status === "added" && <div className="notice ok" role="status">Document added.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not add the document. Check the link is a valid URL.</div>}

      <div className="panel">
        <h2>Add a document</h2>
        <form className="form" action={addDocument}>
          <div className="form two">
            <label>
              Type
              <select name="doc_type" defaultValue="resume">
                <option value="resume">Résumé</option>
                <option value="visa">Visa / work authorization</option>
                <option value="id">ID</option>
                <option value="offer">Offer letter</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              Name
              <input name="file_name" required maxLength={300} placeholder="Resume_2026.pdf" />
            </label>
          </div>
          <label>
            Link (URL)
            <input name="file_url" type="url" required maxLength={2000} placeholder="https://drive.google.com/..." />
          </label>
          <div><Button type="submit">Add document</Button></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>My documents</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.file_name}</td>
                  <td>{TYPE_LABEL[r.doc_type] || r.doc_type}</td>
                  <td>{new Date(r.created_at as string).toLocaleDateString()}</td>
                  <td><a href={r.file_url as string} target="_blank" rel="noreferrer">Open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No documents yet.</p>
        )}
      </div>
    </>
  );
}
