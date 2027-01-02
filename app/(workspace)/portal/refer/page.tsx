import { headers } from "next/headers";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { referFriend } from "./actions";

type Referral = { id: string; friend_name: string; role_interest: string | null; status: string; created_at: string };
type BonusJob = { id: string; title: string; referral_bonus: number };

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
  const [{ db, profile }, { status }, h] = await Promise.all([requireRole(["user"]), searchParams, headers()]);
  const [{ data }, { data: me }, { data: bonusRows }] = await Promise.all([
    db.from("referrals").select("id,friend_name,role_interest,status,created_at").order("created_at", { ascending: false }).limit(100),
    db.from("profiles").select("referral_code").eq("id", profile.id).maybeSingle(),
    db.from("job_orders").select("id,title,referral_bonus").eq("status", "open").not("referral_bonus", "is", null).gt("referral_bonus", 0).order("referral_bonus", { ascending: false }).limit(50),
  ]);
  const referrals = (data as Referral[]) ?? [];
  const code = (me as { referral_code: string | null } | null)?.referral_code ?? null;
  const bonusJobs = (bonusRows as BonusJob[]) ?? [];
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("host") ?? "";
  const link = code ? `${proto}://${host}/r/${code}` : null;

  return (
    <>
      <h1>Refer a friend</h1>
      <p>Know someone looking for a role? Refer them and track the outcome here.</p>
      {status === "sent" && <div className="notice ok" role="status">Referral submitted. Thank you!</div>}
      {status === "error" && <div className="notice err" role="alert">Could not submit. Check the details and try again.</div>}

      {link && (
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Your referral link</h2>
          <p>Share this link. Anyone who fills it in is credited to you automatically.</p>
          <p><a href={link}>{link}</a></p>
        </section>
      )}

      {bonusJobs.length > 0 && (
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Roles with a referral bonus</h2>
          <ul>
            {bonusJobs.map((j) => (
              <li key={j.id}>{j.title} — <strong>₹{j.referral_bonus.toLocaleString("en-IN")}</strong> on a successful join</li>
            ))}
          </ul>
        </section>
      )}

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
