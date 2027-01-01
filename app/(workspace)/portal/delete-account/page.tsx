import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestDeletion } from "./actions";

type Req = { status: string; created_at: string; purge_after: string | null };

export default async function DeleteAccount({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("deletion_requests")
    .select("status,created_at,purge_after")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const existing = data as Req | null;

  return (
    <>
      <h1>Delete my account</h1>
      <p>Request erasure of your personal data under the DPDP Act. Staff will action your request.</p>
      {status === "submitted" && <div className="notice ok" role="status">Deletion request submitted.</div>}
      {status === "confirm" && <div className="notice err" role="alert">Type DELETE to confirm.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit.</div>}

      {existing ? (
        <section className="panel">
          <p>You have a deletion request from {new Date(existing.created_at).toLocaleDateString()}: <span className={`pill ${existing.status}`}>{existing.status}</span></p>
          {existing.status !== "purged" && existing.purge_after && (
            <p style={{ color: "var(--ws-muted)" }}>
              Your data is scheduled for erasure on <strong>{new Date(existing.purge_after).toLocaleDateString()}</strong> (30-day grace). Contact support before then to cancel.
            </p>
          )}
        </section>
      ) : (
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Request deletion</h2>
          <p>This cannot be undone once actioned. You can export your data first from the privacy centre.</p>
          <form className="form" action={requestDeletion}>
            <label>Reason (optional)<textarea name="reason" rows={2} maxLength={1000} /></label>
            <label>Type <strong>DELETE</strong> to confirm<input name="confirm" required /></label>
            <div><SubmitButton pendingLabel="Submitting…">Request deletion</SubmitButton></div>
          </form>
        </section>
      )}
    </>
  );
}
