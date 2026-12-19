"use server";
import { redirect } from "next/navigation";
import { database, config } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { isStrongPassword } from "@/lib/password";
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

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) redirect("/signup?status=error");
  const { url } = config();

  // Admin-create the account, already confirmed — no email, no rate limit, instant.
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (error?.code === "email_exists" || msg.includes("already")) redirect("/signup?status=taken");
    redirect("/signup?status=error");
  }
  await admin.from("profiles").update({ full_name }).eq("id", data.user.id);

  // Establish the session for the new account.
  const db = await database();
  const { error: signInError } = await db.auth.signInWithPassword({ email, password });
  if (signInError) redirect("/login?status=error");

  if (service) await db.rpc("self_enroll", { p_service: service }); // ignore if unavailable/duplicate

  redirect("/");
}
