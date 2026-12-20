"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export const CHANNELS = ["interviews", "offers", "job_matches", "messages", "announcements"] as const;

export async function updateNotificationPrefs(form: FormData) {
  const { db } = await requireRole(["user"]);
  const prefs: Record<string, boolean> = {};
  for (const c of CHANNELS) prefs[c] = form.get(c) === "on";
  const { error } = await db.auth.updateUser({ data: { notification_prefs: prefs } });
  if (error) redirect("/portal/notification-settings?status=error");
  revalidatePath("/portal/notification-settings");
  redirect("/portal/notification-settings?status=saved");
}
