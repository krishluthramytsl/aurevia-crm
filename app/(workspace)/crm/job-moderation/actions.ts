"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  state: z.enum(["ok", "flagged", "removed"]),
  note: z.string().trim().max(1000).optional(),
});

export async function setModeration(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/job-moderation?status=error");
  const { id, state, note } = input.data;
  const { error } = await db.rpc("set_job_moderation", { p_id: id, p_state: state, p_note: note ?? null });
  if (error) redirect("/crm/job-moderation?status=error");
  revalidatePath("/crm/job-moderation");
  redirect("/crm/job-moderation?status=done");
}
