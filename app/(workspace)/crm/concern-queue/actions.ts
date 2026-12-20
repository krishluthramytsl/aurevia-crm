"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "in_progress", "resolved"]),
});

export async function setConcernStatus(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/concern-queue?status=error");
  const { error } = await db.rpc("set_concern_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/concern-queue?status=error");
  revalidatePath("/crm/concern-queue");
  redirect("/crm/concern-queue?status=done");
}
