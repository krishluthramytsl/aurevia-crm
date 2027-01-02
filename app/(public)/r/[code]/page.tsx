import { database } from "@/lib/supabase";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "You've been referred",
  description: "A friend referred you. Share your details and our team will reach out.",
};
export const dynamic = "force-dynamic";

async function claim(form: FormData) {
  "use server";
  const db = await database();
  const code = String(form.get("code") ?? "");
  const name = String(form.get("name") ?? "");
  if (!name.trim()) redirect(`/r/${code}?err=1`);
  const { data, error } = await db.rpc("claim_referral", {
    p_code: code,
    p_name: name,
    p_email: String(form.get("email") ?? ""),
    p_phone: String(form.get("phone") ?? ""),
    p_role: String(form.get("role") ?? ""),
  });
  // data === false means the link code was not recognised.
  redirect(`/r/${code}?` + (error || data === false ? "err=1" : "sent=1"));
}

export default async function ReferralLanding({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ sent?: string; err?: string }>;
}) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);

  return (
    <main className="container" style={{ maxWidth: 560, padding: "3rem 1rem" }}>
      <h1>You&apos;ve been referred</h1>
      <p>A friend thought you&apos;d be a great fit for a role. Leave your details and our team will reach out — no account needed.</p>
      {sp.sent && <div className="notice ok" role="status">Thanks! We&apos;ve got your details and will be in touch.</div>}
      {sp.err && <div className="notice err" role="alert">We couldn&apos;t record that. Check the link and your details, then try again.</div>}
      {!sp.sent && (
        <form className="form" action={claim}>
          <input type="hidden" name="code" value={code} />
          <label>Your name<input name="name" required maxLength={160} /></label>
          <label>Email<input type="email" name="email" maxLength={254} /></label>
          <label>Phone<input name="phone" maxLength={40} /></label>
          <label>Role you want<input name="role" maxLength={160} /></label>
          <div><Button type="submit">Submit</Button></div>
        </form>
      )}
    </main>
  );
}
