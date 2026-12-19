"use server";
import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
import { isStrongPassword } from "@/lib/password";
import { z } from "zod";

export async function setNewPassword(form: FormData) {
  const password = z.string().min(8).max(1024).safeParse(form.get("password"));
  if (!password.success) redirect("/reset?status=error");
  if (!isStrongPassword(password.data)) redirect("/reset?status=weak");
  const db = await database();
  const { data: claims } = await db.auth.getClaims();
  if (!claims?.claims.sub) redirect("/reset?status=expired");
  const { error } = await db.auth.updateUser({ password: password.data });
  if (error) redirect("/reset?status=error");
  await db.auth.signOut();
  redirect("/login?status=reset");
}
