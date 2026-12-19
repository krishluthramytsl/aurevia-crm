import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestReset } from "./actions";
import { site } from "@/lib/site";

export const metadata = { title: "Reset your password" };

export default async function Forgot({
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
        <h2 style={{ fontSize: "2rem" }}>Reset your password</h2>
        <p>Enter your email and we&apos;ll send a reset link.</p>
        {status === "sent" && <div className="notice" role="status">If that email has an account, a reset link is on its way.</div>}
        {status === "error" && <div className="notice err" role="alert">Please enter a valid email.</div>}
        <form className="form" action={requestReset} style={{ marginTop: "1rem" }}>
          <label>Email<input type="email" name="email" autoComplete="username" maxLength={254} required /></label>
          <div><SubmitButton pendingLabel="Sending…">Send reset link</SubmitButton></div>
        </form>
        <p style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
          Remembered it? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
