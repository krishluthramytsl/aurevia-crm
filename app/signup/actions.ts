"use server";
import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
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
  const db = await database();

  const { data, error } = await db.auth.signUp({ email, password });
  if (error) redirect("/signup?status=taken");

  // Instant login (no email confirmation). If signUp did not return a session,
  // confirmation is enabled on the project — send them to sign in after verifying.
  if (!data.session) {
    const { error: signInError } = await db.auth.signInWithPassword({ email, password });
    if (signInError) redirect("/login?status=check");
  }

  await db.rpc("set_my_name", { p_name: full_name });
  if (service) await db.rpc("self_enroll", { p_service: service }); // ignore if unavailable/duplicate

  redirect("/portal");
}
