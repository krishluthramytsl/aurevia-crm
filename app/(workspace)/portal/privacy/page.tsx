import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { updatePrivacy } from "./actions";

export default async function PrivacyCentre({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as { marketing_opt_in?: boolean; discoverable?: boolean };
  const { data: consent } = await db
    .from("consent_events")
    .select("kind,version,granted,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  const events = (consent as { kind: string; version: string; granted: boolean; created_at: string }[]) ?? [];

  return (
    <>
      <h1>Privacy centre</h1>
      <p>Control how your data is used. Essential processing to run your account always applies.</p>
      {status === "saved" && <div className="notice ok" role="status">Preferences saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save. Try again.</div>}

      <section className="panel">
        <form className="form" action={updatePrivacy}>
          <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
            <input type="checkbox" name="find_me" value="on" defaultChecked={!!meta.discoverable} style={{ marginTop: "0.2rem" }} />
            <span><strong>Let employers find my profile.</strong><br /><span style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>Recruiters can discover and contact you.</span></span>
          </label>
          <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
            <input type="checkbox" name="marketing" value="on" defaultChecked={!!meta.marketing_opt_in} style={{ marginTop: "0.2rem" }} />
            <span><strong>Send me job tips and updates by email.</strong><br /><span style={{ fontSize: "0.82rem", color: "var(--ws-muted)" }}>Marketing emails. You can opt out any time.</span></span>
          </label>
          <div><SubmitButton pendingLabel="Saving…">Save preferences</SubmitButton></div>
        </form>
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Your data</h2>
        <p style={{ fontSize: "0.9rem" }}>
          Read our <Link href="/privacy">privacy notice</Link>. Under the DPDP Act you can{" "}
          <a href="/portal/data-export">download a copy of your data</a> or{" "}
          <Link href="/portal/delete-account">request account deletion</Link>. For a correction, raise a{" "}
          <Link href="/portal/support">support ticket</Link>.
        </p>
      </section>

      <section className="panel scroll">
        <h2 style={{ marginTop: 0 }}>Consent history</h2>
        {events.length ? (
          <table>
            <thead><tr><th>When</th><th>Consent</th><th>Notice version</th><th>Decision</th></tr></thead>
            <tbody>
              {events.map((e, i) => (
                <tr key={i}>
                  <td>{new Date(e.created_at).toLocaleString()}</td>
                  <td>{e.kind}</td>
                  <td>{e.version}</td>
                  <td>{e.granted ? "Granted" : "Withdrawn"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ fontSize: "0.9rem", color: "var(--ws-muted)" }}>No consent changes recorded yet.</p>
        )}
      </section>
    </>
  );
}
