"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function toggleGroup(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("group_id"));
  if (!id.success) redirect("/portal/groups?status=error");
  const { error } = await db.rpc("toggle_group_membership", { p_group: id.data });
  if (error) redirect("/portal/groups?status=error");
  revalidatePath("/portal/groups");
  redirect("/portal/groups");
}
