import { requireRole } from "@/lib/access";
import { DocumentUpload } from "./document-upload";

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

  // file_url is either an external link (legacy) or a Storage path we sign now.
  const links = new Map<string, string>();
  await Promise.all(
    rows.map(async (r) => {
      const url = r.file_url as string;
      if (/^https?:\/\//.test(url)) {
        links.set(r.id as string, url);
        return;
      }
      const { data: signed } = await db.storage.from("documents").createSignedUrl(url, 120);
      if (signed?.signedUrl) links.set(r.id as string, signed.signedUrl);
    }),
  );

  return (
    <>
      <h1>My Documents</h1>
      <p>Upload your résumé, work-authorization and other documents for your advisor.</p>

      {status === "error" && <div className="notice err" role="alert">Could not save the document. Try again.</div>}

      <div className="panel">
        <h2>Upload a document</h2>
        <DocumentUpload profileId={profile.id} />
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
                  <td>{links.get(r.id as string) ? <a href={links.get(r.id as string)} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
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
