"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function addTemplate(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = z.object({
    title: z.string().trim().min(1).max(160),
    body: z.string().trim().min(1).max(4000),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/message-templates?status=error");
  const { error } = await db.from("message_templates").insert({ ...input.data, created_by: profile.id });
  if (error) redirect("/crm/message-templates?status=error");
  revalidatePath("/crm/message-templates");
  redirect("/crm/message-templates?status=added");
}

export async function deleteTemplate(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/message-templates?status=error");
  const { error } = await db.from("message_templates").delete().eq("id", id.data);
  if (error) redirect("/crm/message-templates?status=error");
  revalidatePath("/crm/message-templates");
  redirect("/crm/message-templates?status=deleted");
}
