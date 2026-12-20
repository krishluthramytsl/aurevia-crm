"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const addSchema = z.object({
  client: z.string().uuid(),
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().max(320).optional(),
  phone: z.string().trim().max(40).optional(),
  role: z.string().trim().max(120).optional(),
});

export async function addContact(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = addSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/contacts?status=error");
  const { error } = await db.rpc("add_contact", {
    p_client: input.data.client,
    p_name: input.data.name,
    p_email: input.data.email ?? "",
    p_phone: input.data.phone ?? "",
    p_role: input.data.role ?? "",
  });
  if (error) redirect("/crm/contacts?status=error");
  revalidatePath("/crm/contacts");
  redirect("/crm/contacts?status=added");
}

export async function removeContact(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/contacts?status=error");
  const { error } = await db.rpc("remove_contact", { p_id: id.data });
  if (error) redirect("/crm/contacts?status=error");
  revalidatePath("/crm/contacts");
  redirect("/crm/contacts?status=removed");
}
