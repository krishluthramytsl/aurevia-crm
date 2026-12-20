"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({ status: z.enum(["present", "wfh", "absent", "leave"]) });

export async function markAttendance(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/attendance?status=error");
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await db
    .from("attendance")
    .upsert({ profile_id: profile.id, day: today, status: input.data.status }, { onConflict: "profile_id,day" });
  if (error) redirect("/portal/attendance?status=error");
  revalidatePath("/portal/attendance");
  redirect("/portal/attendance?status=marked");
}
