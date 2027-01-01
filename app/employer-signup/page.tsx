import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";
import { employerSignUp } from "./actions";

export const metadata = {
  title: "Employer sign up",
  description: "Create an employer account to post roles and review applicants.",
};

const MSG: Record<string, string> = {
  error: "Something went wrong. Check the form and try again.",
  weak: "Choose a stronger password (8+ chars, mixed).",
  disposable: "Use a company email, not a disposable address.",
  blocked: "We are unable to create an account with these details. Please contact support.",
  consent: "Please accept the privacy notice to continue.",
  taken: "An account with that email already exists. Try logging in.",
};

export default async function EmployerSignup({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return (
    <main className="wrap-narrow section">
      <h1>Create an employer account</h1>
      <p className="lead">Post roles, track applicants, and work with our recruiters — all in one place.</p>
      {status && MSG[status] && <div className="notice err" role="alert">{MSG[status]}</div>}
      <form className="form" action={employerSignUp}>
        <div className="form two">
          <label>Your name<input name="full_name" required maxLength={120} /></label>
          <label>Company<input name="company" required maxLength={160} /></label>
          <label>Work email<input name="email" type="email" required maxLength={254} /></label>
          <label>Password<input name="password" type="password" required minLength={8} maxLength={1024} /></label>
          <label>GSTIN (optional)<input name="gstin" maxLength={20} /></label>
          <label>CIN (optional)<input name="cin" maxLength={24} /></label>
        </div>
        <label className="ws-check">
          <input name="consent" type="checkbox" /> I accept the <Link className="text-link" href="/privacy">privacy notice</Link>.
        </label>
        <div><SubmitButton pendingLabel="Creating…">Create account</SubmitButton></div>
      </form>
      <p style={{ marginTop: "1rem" }}>Already have an account? <Link className="text-link" href="/login">Log in</Link>.</p>
    </main>
  );
}
