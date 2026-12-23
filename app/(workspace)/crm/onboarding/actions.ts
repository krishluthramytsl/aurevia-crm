"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function seedOnboarding(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("joining_id"));
  if (!id.success) redirect("/crm/onboarding?status=error");
  const { error } = await db.rpc("seed_onboarding", { p_joining: id.data });
  if (error) redirect("/crm/onboarding?status=error");
  revalidatePath("/crm/onboarding");
  redirect("/crm/onboarding?status=seeded");
}

export async function toggleTask(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  const done = form.get("done") === "true";
  if (!id.success) redirect("/crm/onboarding?status=error");
  const { error } = await db
    .from("onboarding_tasks")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", id.data);
  if (error) redirect("/crm/onboarding?status=error");
  revalidatePath("/crm/onboarding");
  redirect("/crm/onboarding?status=saved");
}
