"use server";
import { redirect } from "next/navigation";
import { database, config } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { isStrongPassword } from "@/lib/password";
import { isDisposableEmail } from "@/lib/trust";
import { CONSENT_VERSION } from "@/lib/consent";
import { z } from "zod";

const schema = z.object({
  full_name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(8).max(1024),
  service: z.string().regex(/^[a-z0-9-]*$/).max(70).optional(),
});

export async function signUp(form: FormData) {
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/signup?status=error");
  const { full_name, email, password, service } = input.data;
  if (!isStrongPassword(password)) redirect("/signup?status=weak");
  // Bot defence: reject disposable/throwaway email providers.
  if (isDisposableEmail(email)) redirect("/signup?status=disposable");
  // DPDP: explicit consent to the privacy notice is required to create an account.
  if (form.get("consent") !== "on") redirect("/signup?status=consent");
  // Separate, optional opt-ins (default off). Stored with a timestamp for auditability.
  const marketing_opt_in = form.get("marketing") === "on";
  const discoverable = form.get("find_me") === "on";
  const consent_ts = new Date().toISOString();

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) redirect("/signup?status=error");
  const { url } = config();

  // Admin-create the account, already confirmed — no email, no rate limit, instant.
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  // Fraud: refuse sign-ups from a blocklisted email or email domain.
  const domain = email.split("@")[1] ?? "";
  const [emailBlock, domainBlock] = await Promise.all([
    admin.rpc("is_blocked", { p_kind: "email", p_value: email }),
    admin.rpc("is_blocked", { p_kind: "domain", p_value: domain }),
  ]);
  if (emailBlock.data === true || domainBlock.data === true) redirect("/signup?status=blocked");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, marketing_opt_in, discoverable, consent_ts },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (error?.code === "email_exists" || msg.includes("already")) redirect("/signup?status=taken");
    redirect("/signup?status=error");
  }
  await admin.from("profiles").update({ full_name }).eq("id", data.user.id);

  // DPDP: record each consent decision against the privacy-notice version in force.
  await admin.from("consent_events").insert([
    { profile_id: data.user.id, kind: "privacy", version: CONSENT_VERSION, granted: true },
    { profile_id: data.user.id, kind: "marketing", version: CONSENT_VERSION, granted: marketing_opt_in },
    { profile_id: data.user.id, kind: "discoverable", version: CONSENT_VERSION, granted: discoverable },
  ]);

  // Establish the session for the new account.
  const db = await database();
  const { error: signInError } = await db.auth.signInWithPassword({ email, password });
  if (signInError) redirect("/login?status=error");

  if (service) await db.rpc("self_enroll", { p_service: service }); // ignore if unavailable/duplicate

  redirect("/");
}
