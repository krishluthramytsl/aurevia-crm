"use server";
import { redirect } from "next/navigation";
import { database, config } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { isStrongPassword } from "@/lib/password";
import { isDisposableEmail } from "@/lib/trust";
import { z } from "zod";

const schema = z.object({
  full_name: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(8).max(1024),
  gstin: z.string().trim().max(20).optional(),
  cin: z.string().trim().max(24).optional(),
});

export async function employerSignUp(form: FormData) {
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/employer-signup?status=error");
  const { full_name, company, email, password, gstin, cin } = input.data;
  if (!isStrongPassword(password)) redirect("/employer-signup?status=weak");
  if (isDisposableEmail(email)) redirect("/employer-signup?status=disposable");
  if (form.get("consent") !== "on") redirect("/employer-signup?status=consent");

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) redirect("/employer-signup?status=error");
  const { url } = config();
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  // Fraud: refuse sign-ups from a blocklisted email or email domain.
  const domain = email.split("@")[1] ?? "";
  const [emailBlock, domainBlock] = await Promise.all([
    admin.rpc("is_blocked", { p_kind: "email", p_value: email }),
    admin.rpc("is_blocked", { p_kind: "domain", p_value: domain }),
  ]);
  if (emailBlock.data === true || domainBlock.data === true) redirect("/employer-signup?status=blocked");

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, account_type: "employer" },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (error?.code === "email_exists" || msg.includes("already")) redirect("/employer-signup?status=taken");
    redirect("/employer-signup?status=error");
  }
  const uid = data.user.id;
  // Promote to employer and attach their company. Service role bypasses RLS.
  await admin.from("profiles").update({ role: "employer", full_name }).eq("id", uid);
  const { error: cErr } = await admin.from("clients").insert({
    name: company,
    status: "prospect",
    employer_profile: uid,
    gstin: gstin || null,
    cin: cin || null,
  });
  if (cErr) redirect("/employer-signup?status=error");

  const db = await database();
  const { error: signInError } = await db.auth.signInWithPassword({ email, password });
  if (signInError) redirect("/login?status=error");
  redirect("/employer");
}
