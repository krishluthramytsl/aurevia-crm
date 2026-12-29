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

const placeSchema = z.object({
  submission_id: z.string().uuid(),
  start_date: z.string().trim().min(1).max(40),
  bill_rate: z.coerce.number().min(0).max(100000000).optional(),
  pay_rate: z.coerce.number().min(0).max(100000000).optional(),
});

export async function placeSubmission(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = placeSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/placements?status=error");
  const d = input.data;
  const { error } = await db.rpc("place_submission", {
    p_submission: d.submission_id,
    p_start: d.start_date,
    p_bill: d.bill_rate === undefined || Number.isNaN(d.bill_rate) ? null : d.bill_rate,
    p_pay: d.pay_rate === undefined || Number.isNaN(d.pay_rate) ? null : d.pay_rate,
  });
  if (error) redirect("/crm/placements?status=placeerror");
  revalidatePath("/crm/placements");
  redirect("/crm/placements?status=placed");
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

export async function addSplit(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const d = z
    .object({
      placement_id: z.string().uuid(),
      partner: z.string().trim().min(1).max(120),
      role: z.string().trim().max(60).optional(),
      pct: z.coerce.number().min(0).max(100),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/crm/placements?status=error");
  const { placement_id, partner, role, pct } = d.data;
  // Keep the total share at or below 100%.
  const { data: existing } = await db.from("placement_splits").select("pct").eq("placement_id", placement_id);
  const used = (existing ?? []).reduce((s, r) => s + Number(r.pct || 0), 0);
  if (used + pct > 100.0001) redirect("/crm/placements?status=splitover");
  const { error } = await db.from("placement_splits").insert({ placement_id, partner, role: role || null, pct });
  if (error) redirect("/crm/placements?status=error");
  revalidatePath("/crm/placements");
  redirect("/crm/placements?status=splitadded");
}

export async function removeSplit(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/placements?status=error");
  const { error } = await db.from("placement_splits").delete().eq("id", id.data);
  if (error) redirect("/crm/placements?status=error");
  revalidatePath("/crm/placements");
  redirect("/crm/placements?status=splitremoved");
}
