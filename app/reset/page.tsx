import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";
import { PasswordField } from "../login/password-field";
import { setNewPassword } from "./actions";
import { site } from "@/lib/site";
import { passwordRules } from "@/lib/password";

export const metadata = { title: "Set a new password" };

export default async function Reset({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem" }}>
      <div className="card" style={{ width: "min(430px, 100%)" }}>
        <Link href="/" className="brand" style={{ marginBottom: "1.4rem" }}>
          <span className="mark">{site.name.charAt(0)}</span> {site.name}
        </Link>
        <h2 style={{ fontSize: "2rem" }}>Set a new password</h2>
        <p>Choose a new password for your account.</p>
        {status === "expired" && <div className="notice err" role="alert">This reset link has expired. <Link href="/forgot">Request a new one</Link>.</div>}
        {status === "weak" && <div className="notice err" role="alert">{passwordRules}</div>}
        {status === "error" && <div className="notice err" role="alert">Could not update the password. Try again.</div>}
        <form className="form" action={setNewPassword} style={{ marginTop: "1rem" }}>
          <PasswordField label="New password" autoComplete="new-password" minLength={8} />
          <p style={{ fontSize: "0.8rem", color: "var(--muted, #666)", marginTop: "-0.4rem" }}>{passwordRules}</p>
          <div><SubmitButton pendingLabel="Saving…">Update password</SubmitButton></div>
        </form>
      </div>
    </main>
  );
}
