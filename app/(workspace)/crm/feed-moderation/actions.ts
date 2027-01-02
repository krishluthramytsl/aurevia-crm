"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function moderatePost(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({ id: z.string().uuid(), hidden: z.enum(["0", "1"]) }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/feed-moderation?status=error");
  const { error } = await db.rpc("moderate_post", { p_post: input.data.id, p_hidden: input.data.hidden === "1" });
  if (error) redirect("/crm/feed-moderation?status=error");
  revalidatePath("/crm/feed-moderation");
  revalidatePath("/portal/feed");
  redirect("/crm/feed-moderation?status=done");
}
