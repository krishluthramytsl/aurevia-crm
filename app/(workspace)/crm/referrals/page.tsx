import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { setReferralStatus } from "./actions";

type Referral = {
  id: string;
  friend_name: string;
  friend_email: string | null;
  friend_phone: string | null;
  role_interest: string | null;
  note: string | null;
  status: string;
  reward_note: string | null;
  created_at: string;
};

const NEXT: Record<string, string[]> = {
  new: ["invited", "rejected"],
  invited: ["joined", "rejected"],
  joined: [],
  rejected: ["new"],
};

export default async function Referrals({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("referrals")
    .select("id,friend_name,friend_email,friend_phone,role_interest,note,status,reward_note,created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  const rows = (data as Referral[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Referrals</h1>
          <p>Candidate referrals and their outcome.</p>
        </div>
      </div>
      {status === "moved" && <div className="notice ok" role="status">Referral updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Update failed. Try again.</div>}

      <div className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Friend</th><th>Contact</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.friend_name}{r.note ? <div style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>{r.note}</div> : null}</td>
                  <td style={{ fontSize: "0.82rem" }}>{r.friend_email || "—"}<br />{r.friend_phone || ""}</td>
                  <td>{r.role_interest || "—"}</td>
                  <td><span className={`pill ${r.status}`}>{r.status}</span>{r.reward_note ? <div style={{ fontSize: "0.75rem" }}>{r.reward_note}</div> : null}</td>
                  <td>
                    <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                      {(NEXT[r.status] ?? []).map((s) => (
                        <form key={s} action={setReferralStatus}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value={s} />
                          <SubmitButton className="ghost" pendingLabel="…">{s}</SubmitButton>
                        </form>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No referrals yet.</p>
        )}
      </div>
    </>
  );
}
