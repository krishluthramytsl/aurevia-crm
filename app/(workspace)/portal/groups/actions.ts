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

export async function postToGroup(form: FormData) {
  const { db, profile } = await requireRole(["user", "admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("group_id"));
  const body = z.string().trim().min(1).max(4000).safeParse(form.get("body"));
  if (!id.success || !body.success) redirect("/portal/groups?status=error");
  const { error } = await db.from("group_posts").insert({ group_id: id.data, author: profile.id, body: body.data });
  if (error) redirect("/portal/groups?status=error");
  revalidatePath("/portal/groups");
  redirect("/portal/groups?status=posted");
}
