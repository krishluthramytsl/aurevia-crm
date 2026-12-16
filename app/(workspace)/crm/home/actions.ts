"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const statusSchema = z.enum(["present", "wfh", "absent"]);

export async function markAttendance(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const status = statusSchema.safeParse(form.get("status"));
  if (!status.success) redirect("/crm/home?status=error");
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  const dayStr = day.toISOString().slice(0, 10);
  const { error } = await db
    .from("attendance")
    .upsert(
      { profile_id: profile.id, day: dayStr, status: status.data, marked_at: new Date().toISOString() },
      { onConflict: "profile_id,day" },
    );
  if (error) redirect("/crm/home?status=error");
  revalidatePath("/crm/home");
  redirect("/crm/home?status=marked");
}
