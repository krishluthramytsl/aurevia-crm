"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function requestConnection(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const to = z.string().uuid().safeParse(form.get("addressee"));
  if (!to.success) redirect("/portal/network?status=error");
  const { error } = await db.rpc("request_connection", { p_addressee: to.data });
  if (error) redirect("/portal/network?status=error");
  revalidatePath("/portal/network");
  redirect("/portal/network?status=sent");
}

export async function respondConnection(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  const action = z.enum(["accept", "decline", "block"]).safeParse(form.get("action"));
  if (!id.success || !action.success) redirect("/portal/network?status=error");
  const { error } = await db.rpc("respond_connection", { p_id: id.data, p_action: action.data });
  if (error) redirect("/portal/network?status=error");
  revalidatePath("/portal/network");
  redirect("/portal/network?status=done");
}

export async function toggleFollow(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const to = z.string().uuid().safeParse(form.get("followee"));
  if (!to.success) redirect("/portal/network?status=error");
  const { error } = await db.rpc("toggle_follow", { p_followee: to.data });
  if (error) redirect("/portal/network?status=error");
  revalidatePath("/portal/network");
  redirect("/portal/network");
}
