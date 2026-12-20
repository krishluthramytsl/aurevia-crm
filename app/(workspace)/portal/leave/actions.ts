"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z
  .object({
    leave_type: z.enum(["paid", "unpaid", "sick", "casual"]),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.string().trim().max(1000).optional(),
  })
  .refine((d) => d.end_date >= d.start_date, { message: "end before start" });

function dayCount(start: string, end: string) {
  const ms = Date.parse(end) - Date.parse(start);
  return Math.min(60, Math.max(1, Math.round(ms / 86400000) + 1));
}

export async function requestLeave(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/leave?status=error");
  const d = input.data;
  const { error } = await db.from("leave_requests").insert({
    profile_id: profile.id,
    leave_type: d.leave_type,
    start_date: d.start_date,
    end_date: d.end_date,
    days: dayCount(d.start_date, d.end_date),
    reason: d.reason || null,
  });
  if (error) redirect("/portal/leave?status=error");
  revalidatePath("/portal/leave");
  redirect("/portal/leave?status=submitted");
}
