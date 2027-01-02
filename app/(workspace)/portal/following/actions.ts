"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function unfollow(form: FormData) {
  const { db } = await requireRole(["user"]);
  const client = z.string().uuid().safeParse(form.get("client_id"));
  if (!client.success) redirect("/portal/following");
  // toggle_company_follow flips state; the caller only shows "unfollow" for
  // companies already followed, so this removes the follow.
  await db.rpc("toggle_company_follow", { p_client: client.data });
  revalidatePath("/portal/following");
  redirect("/portal/following");
}
