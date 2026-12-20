"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
});

export async function decideLeave(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/leave?status=error");
  const { error } = await db
    .from("leave_requests")
    .update({ status: input.data.decision })
    .eq("id", input.data.id);
  if (error) redirect("/crm/leave?status=error");
  revalidatePath("/crm/leave");
  redirect("/crm/leave?status=done");
}
