import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { referFriend } from "./actions";

type Referral = { id: string; friend_name: string; role_interest: string | null; status: string; created_at: string };

const STATUS_LABEL: Record<string, string> = {
  new: "Submitted",
  invited: "Invited",
  joined: "Joined",
  rejected: "Not a fit",
};

export default async function Refer({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db
    .from("referrals")
    .select("id,friend_name,role_interest,status,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const referrals = (data as Referral[]) ?? [];

  return (
    <>
      <h1>Refer a friend</h1>
      <p>Know someone looking for a role? Refer them and track the outcome here.</p>
      {status === "sent" && <div className="notice ok" role="status">Referral submitted. Thank you!</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit. Check the details and try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New referral</h2>
        <form className="form" action={referFriend}>
          <div className="form two">
            <label>Friend&apos;s name<input name="friend_name" required maxLength={160} /></label>
            <label>Email<input type="email" name="friend_email" maxLength={254} /></label>
            <label>Phone<input name="friend_phone" maxLength={40} /></label>
            <label>Role they want<input name="role_interest" maxLength={160} /></label>
          </div>
          <label>Note<textarea name="note" rows={3} maxLength={2000} /></label>
          <div><SubmitButton pendingLabel="Sending…">Submit referral</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Your referrals</h2>
        {referrals.length ? (
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {referrals.map((r) => (
                <tr key={r.id}>
                  <td>{r.friend_name}</td>
                  <td>{r.role_interest || "—"}</td>
                  <td><span className={`pill ${r.status}`}>{STATUS_LABEL[r.status] || r.status}</span></td>
                  <td>{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No referrals yet.</p>
        )}
      </section>
    </>
  );
}
