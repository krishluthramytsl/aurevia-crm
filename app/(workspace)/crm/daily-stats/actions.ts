"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function refreshDailyStats() {
  const { db } = await requireRole(["admin", "super_admin"]);
  const { error } = await db.rpc("refresh_daily_stats");
  revalidatePath("/crm/daily-stats");
  redirect("/crm/daily-stats?status=" + (error ? "error" : "refreshed"));
}
