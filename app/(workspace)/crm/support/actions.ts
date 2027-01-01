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

const linkSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["candidate", "job", "placement", "client"]).or(z.literal("")),
  related_id: z.string().uuid().optional().or(z.literal("")),
});

export async function linkTicket(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = linkSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/support");
  const clear = !input.data.kind || !input.data.related_id;
  const { error } = await db.rpc("set_ticket_link", {
    p_id: input.data.id,
    p_kind: clear ? null : input.data.kind,
    p_related: clear ? null : input.data.related_id,
  });
  if (error) redirect(`/crm/support/${input.data.id}?status=error`);
  revalidatePath(`/crm/support/${input.data.id}`);
  redirect(`/crm/support/${input.data.id}?status=linked`);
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
