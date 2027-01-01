"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function purgeDue() {
  const { db } = await requireRole(["admin", "super_admin"]);
  const { error } = await db.rpc("purge_due_deletions");
  if (error) redirect("/crm/erasure?status=error");
  revalidatePath("/crm/erasure");
  redirect("/crm/erasure?status=purged");
}

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "actioned", "rejected"]),
});

export async function setDeletionStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = statusSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/erasure?status=error");
  const { error } = await db.rpc("set_deletion_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/erasure?status=error");
  revalidatePath("/crm/erasure");
  redirect("/crm/erasure?status=moved");
}
