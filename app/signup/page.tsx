import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";
import { signUp } from "./actions";
import { site } from "@/lib/site";
import { catalog } from "@/lib/catalog";
import { PasswordField } from "../login/password-field";
import { passwordRules } from "@/lib/password";

export const metadata = { title: "Create your account" };

export default async function Signup({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; service?: string }>;
}) {
  const { status, service } = await searchParams;
  const picked = service
    ? (await catalog()).find((s) => s.slug === service)
    : undefined;

  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem" }}>
      <div className="card" style={{ width: "min(430px, 100%)" }}>
        <Link href="/" className="brand" style={{ marginBottom: "1.4rem" }}>
          <span className="mark">{site.name.charAt(0)}</span> {site.name}
        </Link>
        <h2 style={{ fontSize: "2rem" }}>Create your account</h2>
        <p>
          {picked
            ? `Get started with ${picked.title}. Track it in your portal.`
            : "Set up your candidate portal — track your services and next steps."}
        </p>
        {status === "taken" && <div className="notice err" role="alert">That email is already registered. <Link href="/login">Sign in</Link> instead.</div>}
        {status === "ratelimit" && <div className="notice err" role="alert">Too many sign-up attempts right now. Please try again in a few minutes.</div>}
        {status === "weak" && <div className="notice err" role="alert">{passwordRules}</div>}
        {status === "consent" && <div className="notice err" role="alert">Please accept the privacy notice to create your account.</div>}
        {status === "disposable" && <div className="notice err" role="alert">Please use a permanent email address — disposable inboxes are not accepted.</div>}
        {status === "blocked" && <div className="notice err" role="alert">We are unable to create an account with these details. Please contact support.</div>}
        {status === "error" && <div className="notice err" role="alert">Please check your details and try again.</div>}
        <form className="form" action={signUp} style={{ marginTop: "1rem" }}>
          {picked && <input type="hidden" name="service" value={picked.slug} />}
          <label>Full name<input name="full_name" autoComplete="name" maxLength={120} required /></label>
          <label>Email<input type="email" name="email" autoComplete="username" maxLength={254} required /></label>
          <PasswordField label="Password" autoComplete="new-password" minLength={8} />
          <p style={{ fontSize: "0.8rem", color: "var(--muted, #666)", marginTop: "-0.4rem" }}>{passwordRules}</p>
          <label className="checkline" style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", fontSize: "0.85rem" }}>
            <input type="checkbox" name="consent" value="on" required style={{ marginTop: "0.2rem" }} />
            <span>I agree to the <Link href="/privacy">privacy notice</Link> and the processing of my data to deliver these services. <em>(required)</em></span>
          </label>
          <label className="checkline" style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", fontSize: "0.85rem" }}>
            <input type="checkbox" name="find_me" value="on" style={{ marginTop: "0.2rem" }} />
            <span>Let employers find my profile.</span>
          </label>
          <label className="checkline" style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", fontSize: "0.85rem" }}>
            <input type="checkbox" name="marketing" value="on" style={{ marginTop: "0.2rem" }} />
            <span>Send me job tips and updates by email.</span>
          </label>
          <div><SubmitButton pendingLabel="Creating…">Create account</SubmitButton></div>
        </form>
        <p style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
