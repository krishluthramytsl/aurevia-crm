"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "completed", "backed_out", "refund"]),
});

const editSchema = z.object({
  id: z.string().uuid(),
  bill_rate: z.coerce.number().min(0).max(100000000).optional(),
  pay_rate: z.coerce.number().min(0).max(100000000).optional(),
  revenue: z.coerce.number().min(0).max(1000000000000).optional(),
  end_date: z.string().trim().max(40).optional(),
});

function emptyToNull(v: number | undefined): number | null {
  return v === undefined || Number.isNaN(v) ? null : v;
}

export async function updatePlacementStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = statusSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/placements?status=error");
  const { error } = await db.from("placements").update({ status: input.data.status }).eq("id", input.data.id);
  if (error) redirect("/crm/placements?status=error");
  revalidatePath("/crm/placements");
  redirect("/crm/placements?status=updated");
}

export async function updatePlacement(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = editSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/placements?status=error");
  const d = input.data;
  const { error } = await db
    .from("placements")
    .update({
      bill_rate: emptyToNull(d.bill_rate),
      pay_rate: emptyToNull(d.pay_rate),
      revenue: emptyToNull(d.revenue),
      end_date: d.end_date ? d.end_date : null,
    })
    .eq("id", d.id);
  if (error) redirect("/crm/placements?status=error");
  revalidatePath("/crm/placements");
  redirect("/crm/placements?status=updated");
}
