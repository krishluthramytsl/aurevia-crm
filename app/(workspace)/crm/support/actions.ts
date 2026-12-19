"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const replySchema = z.object({
  ticket: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
  internal: z.string().optional(),
});

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "pending", "resolved", "closed"]),
});

export async function staffReply(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = replySchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/support");
  const { error } = await db.rpc("reply_ticket", {
    p_ticket: input.data.ticket,
    p_body: input.data.body,
    p_internal: input.data.internal === "on",
  });
  if (error) redirect(`/crm/support/${input.data.ticket}?status=error`);
  revalidatePath(`/crm/support/${input.data.ticket}`);
  redirect(`/crm/support/${input.data.ticket}?status=sent`);
}

export async function setStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = statusSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/support");
  const { error } = await db.rpc("set_ticket_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect(`/crm/support/${input.data.id}?status=error`);
  revalidatePath(`/crm/support/${input.data.id}`);
  redirect(`/crm/support/${input.data.id}?status=moved`);
}
