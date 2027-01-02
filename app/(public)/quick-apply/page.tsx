import { database } from "@/lib/supabase";
import { logEvent } from "@/lib/events";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Kinetic } from "@/components/fx";

export const metadata = {
  title: "Quick apply",
  description: "Apply in under a minute — no CV, no account. Just the basics and we call you.",
};

async function submit(form: FormData) {
  "use server";
  const db = await database();
  const phone = String(form.get("phone") ?? "");
  // Fraud: refuse a blocklisted phone number before recording the lead.
  const { data: blocked } = await db.rpc("is_blocked", { p_kind: "phone", p_value: phone });
  if (blocked === true) redirect("/quick-apply?err=1");
  const { error } = await db.rpc("submit_quick_apply", {
    p_name: String(form.get("name") ?? ""),
    p_phone: phone,
    p_role: String(form.get("role") ?? ""),
    p_city: String(form.get("city") ?? ""),
    p_skills: String(form.get("skills") ?? ""),
    p_work_auth: String(form.get("work_auth") ?? ""),
  });
  if (!error) await logEvent(db, "apply", "quick_apply.submitted", null);
  redirect("/quick-apply?" + (error ? "err=1" : "sent=1"));
}

export default async function QuickApply({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(340px,44vh,440px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap"><div className="hero-inner">
          <p className="hero-eyebrow">Quick apply</p>
          <Kinetic as="h1" text="Apply in under a minute" />
          <p className="lead">No CV, no account. Share the basics and a recruiter calls you back.</p>
        </div></div>
      </section>

      <section className="wrap-narrow section">
        {sp.sent && <p className="notice" role="status">Got it. A recruiter will call you shortly.</p>}
        {sp.err && <p className="notice" role="alert">Could not submit. Check your phone number and try again.</p>}
        <form action={submit} className="sourcing">
          <label>Full name<input name="name" required maxLength={120} /></label>
          <label>Phone<input name="phone" type="tel" required maxLength={30} placeholder="e.g. +91 98xxxxxxx" /></label>
          <label>Role you want<input name="role" maxLength={120} placeholder="e.g. Delivery driver, Warehouse" /></label>
          <label>City<input name="city" maxLength={120} /></label>
          <label>Top skills<input name="skills" maxLength={500} placeholder="comma separated" /></label>
          <label>Work authorization<input name="work_auth" maxLength={60} placeholder="e.g. Citizen, Work permit" /></label>
          <Button type="submit">Submit</Button>
        </form>
      </section>
    </main>
  );
}
