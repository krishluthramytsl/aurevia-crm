"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function rateInterview(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = z.object({
    id: z.string().uuid(),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(2000).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/interviews?status=error");
  const { error } = await db.rpc("rate_interview", { p_id: input.data.id, p_rating: input.data.rating, p_comment: input.data.comment ?? "" });
  if (error) redirect("/portal/interviews?status=error");
  revalidatePath("/portal/interviews");
  redirect("/portal/interviews?status=rated");
}

export async function chooseSlot(form: FormData) {
  const { db } = await requireRole(["user"]);
  const id = z.string().uuid().safeParse(form.get("slot_id"));
  if (!id.success) redirect("/portal/interviews?status=error");
  const { error } = await db.rpc("choose_interview_slot", { p_slot: id.data });
  if (error) redirect("/portal/interviews?status=error");
  revalidatePath("/portal/interviews");
  redirect("/portal/interviews?status=chosen");
}
