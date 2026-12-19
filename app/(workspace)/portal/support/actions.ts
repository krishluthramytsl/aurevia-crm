"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const openSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  category: z.string().trim().max(20).optional(),
  body: z.string().trim().min(1).max(4000),
});

const replySchema = z.object({
  ticket: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
});

export async function openTicket(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const input = openSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/support?status=error");
  const { error } = await db.rpc("open_ticket", {
    p_subject: input.data.subject,
    p_category: input.data.category ?? "general",
    p_body: input.data.body,
  });
  if (error) redirect("/portal/support?status=error");
  revalidatePath("/portal/support");
  redirect("/portal/support?status=opened");
}

export async function replyTicket(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const input = replySchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/support");
  const { error } = await db.rpc("reply_ticket", {
    p_ticket: input.data.ticket,
    p_body: input.data.body,
    p_internal: false,
  });
  if (error) redirect(`/portal/support/${input.data.ticket}?status=error`);
  revalidatePath(`/portal/support/${input.data.ticket}`);
  redirect(`/portal/support/${input.data.ticket}?status=sent`);
}
