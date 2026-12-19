"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const scheduleSchema = z.object({
  candidate: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  mode: z.enum(["phone", "video", "onsite", "panel"]),
  scheduled_at: z.string().trim().min(1).max(40),
  location: z.string().trim().max(400).optional(),
});

export async function scheduleInterview(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = scheduleSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const d = input.data;
  const { error } = await db.rpc("schedule_interview", {
    p_candidate: d.candidate,
    p_title: d.title,
    p_mode: d.mode,
    p_when: new Date(d.scheduled_at).toISOString(),
    p_location: d.location ?? "",
  });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=scheduled");
}

export async function setInterviewStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), status: z.enum(["scheduled", "completed", "cancelled", "no_show"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const { error } = await db.rpc("set_interview_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}
