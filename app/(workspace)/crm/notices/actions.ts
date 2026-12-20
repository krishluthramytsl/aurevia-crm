"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(4000).optional(),
  pinned: z.string().optional(),
});

export async function createNotice(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/notices?status=error");
  const { error } = await db.from("notices").insert({
    title: input.data.title,
    body: input.data.body || null,
    pinned: input.data.pinned === "on",
    created_by: profile.id,
  });
  if (error) redirect("/crm/notices?status=error");
  revalidatePath("/crm/notices");
  redirect("/crm/notices?status=created");
}

export async function togglePin(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  const pinned = form.get("pinned") === "true";
  if (!id.success) redirect("/crm/notices?status=error");
  const { error } = await db.rpc("set_notice_pinned", { p_id: id.data, p_pinned: !pinned });
  if (error) redirect("/crm/notices?status=error");
  revalidatePath("/crm/notices");
  redirect("/crm/notices?status=updated");
}

export async function deleteNotice(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/notices?status=error");
  const { error } = await db.rpc("delete_notice", { p_id: id.data });
  if (error) redirect("/crm/notices?status=error");
  revalidatePath("/crm/notices");
  redirect("/crm/notices?status=deleted");
}
