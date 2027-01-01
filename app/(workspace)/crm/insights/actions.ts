"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const KEYS = ["stale_jobs", "stuck_subs", "idle_interview", "ending_soon", "prospects"] as const;

export async function dismissNudge(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const key = z.enum(KEYS).safeParse(form.get("key"));
  if (!key.success) redirect("/crm/insights?status=error");
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/crm/insights?status=error");
  const { error } = await db.from("insight_dismissals").insert({ staff_id: user.id, nudge_key: key.data });
  if (error) redirect("/crm/insights?status=error");
  revalidatePath("/crm/insights");
  redirect("/crm/insights?status=dismissed");
}
