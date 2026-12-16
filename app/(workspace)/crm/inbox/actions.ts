"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const idSchema = z.string().uuid();

// Mark a single notification read. RLS already limits updates to the caller's
// own rows, so no extra owner filter is required (we add profile_id anyway).
export async function markRead(form: FormData) {
  const { db, profile } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.safeParse(form.get("id"));
  if (!id.success) return;
  await db
    .from("notifications")
    .update({ read: true })
    .eq("id", id.data)
    .eq("profile_id", profile.id);
  revalidatePath("/crm/inbox");
}

// Mark every unread notification for the current user as read.
export async function markAllRead() {
  const { db, profile } = await requireRole(["admin", "super_admin"]);
  await db
    .from("notifications")
    .update({ read: true })
    .eq("profile_id", profile.id)
    .eq("read", false);
  revalidatePath("/crm/inbox");
}
