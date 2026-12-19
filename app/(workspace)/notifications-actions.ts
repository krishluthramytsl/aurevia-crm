"use server";
import { currentProfile } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export async function markAllNotificationsRead() {
  const { db } = await currentProfile();
  await db.from("notifications").update({ read: true }).eq("read", false);
  revalidatePath("/crm");
  revalidatePath("/portal");
}

export async function markNotificationRead(id: string) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return;
  const { db } = await currentProfile();
  await db.from("notifications").update({ read: true }).eq("id", parsed.data);
  revalidatePath("/crm");
  revalidatePath("/portal");
}
