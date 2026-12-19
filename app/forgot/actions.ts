"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
import { z } from "zod";

export async function requestReset(form: FormData) {
  const email = z.string().email().max(254).safeParse(form.get("email"));
  if (!email.success) redirect("/forgot?status=error");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  const redirectTo = `${proto}://${host}/auth/callback?next=/reset`;
  const db = await database();
  // Always report success — do not reveal whether an email is registered.
  await db.auth.resetPasswordForEmail(email.data.toLowerCase(), { redirectTo });
  redirect("/forgot?status=sent");
}
