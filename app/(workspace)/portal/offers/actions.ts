"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function counterOffer(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = z.object({
    id: z.string().uuid(),
    compensation: z.string().trim().max(120).optional(),
    note: z.string().trim().max(2000).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/offers?status=error");
  const { error } = await db.rpc("counter_offer", {
    p_offer: input.data.id,
    p_comp: input.data.compensation ?? "",
    p_note: input.data.note ?? "",
  });
  if (error) redirect("/portal/offers?status=error");
  revalidatePath("/portal/offers");
  redirect("/portal/offers?status=countered");
}
