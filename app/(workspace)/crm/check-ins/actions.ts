"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  placement_id: z.string().uuid(),
  milestone: z.coerce.number().int().min(1).max(3650),
  sentiment: z.enum(["good", "ok", "at_risk"]),
  note: z.string().trim().max(4000).optional(),
});

export async function logCheckIn(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/check-ins?status=error");
  const { data: { user } } = await db.auth.getUser();
  const { error } = await db.from("check_ins").insert({
    placement_id: input.data.placement_id,
    milestone: input.data.milestone,
    sentiment: input.data.sentiment,
    note: input.data.note || null,
    created_by: user?.id ?? null,
  });
  if (error) redirect("/crm/check-ins?status=error");
  revalidatePath("/crm/check-ins");
  redirect("/crm/check-ins?status=logged");
}
