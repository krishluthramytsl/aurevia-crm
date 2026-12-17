"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function claimEnrollment(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({ id: z.string().uuid() }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/enrollments?status=error");
  const { error } = await db.rpc("claim_enrollment", { p_id: input.data.id });
  if (error) redirect("/crm/enrollments?status=error");
  revalidatePath("/crm/enrollments");
  redirect("/crm/enrollments?status=claimed");
}

export async function updateEnrollment(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({
      id: z.string().uuid(),
      status: z.enum(["onboarding", "active", "completed", "closed"]),
      next_action: z.string().trim().max(1000),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/enrollments?status=error");
  const { error } = await db.rpc("update_enrollment", {
    p_id: input.data.id,
    p_status: input.data.status,
    p_next_action: input.data.next_action,
  });
  if (error) redirect("/crm/enrollments?status=error");
  revalidatePath("/crm/enrollments");
  redirect("/crm/enrollments?status=saved");
}
