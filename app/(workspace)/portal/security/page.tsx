import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { signOutEverywhere } from "./actions";

export default async function Security() {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const { data } = await db.auth.getUser();
  const lastSignIn = data.user?.last_sign_in_at;
  const email = data.user?.email;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Security</h1>
          <p>Review your account and lock it down if you see anything you don&apos;t recognise.</p>
        </div>
      </div>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>This account</h2>
        <p style={{ fontSize: "0.9rem" }}>Signed in as <strong>{email}</strong>.</p>
        {lastSignIn && <p style={{ fontSize: "0.9rem", color: "var(--ws-muted)" }}>Last sign-in: {new Date(lastSignIn).toLocaleString()}</p>}
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>This wasn&apos;t me</h2>
        <p style={{ fontSize: "0.9rem" }}>
          Sign out of every device and browser where this account is open, including this one.
          You&apos;ll need to sign in again. Change your password afterwards if you suspect someone else had access.
        </p>
        <form action={signOutEverywhere}>
          <SubmitButton pendingLabel="Signing out…">Sign out everywhere</SubmitButton>
        </form>
      </section>
    </>
  );
}
