import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signIn } from "./actions";
import { site } from "@/lib/site";
import { PasswordField } from "./password-field";

export const metadata = { title: "Sign in" };

export default async function Login({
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
        <h2 style={{ fontSize: "2rem" }}>Sign in</h2>
        <p>For invited candidates and staff.</p>
        {status === "access" && <div className="notice err" role="alert">Your account does not have access.</div>}
        {status === "error" && <div className="notice err" role="alert">Sign-in could not be verified.</div>}
        <form className="form" action={signIn} style={{ marginTop: "1rem" }}>
          <label>Email<input type="email" name="email" autoComplete="username" required /></label>
          <PasswordField />
          <div><Button type="submit">Sign in</Button></div>
        </form>
      </div>
    </main>
  );
}
