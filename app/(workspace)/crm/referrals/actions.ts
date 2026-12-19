"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "invited", "joined", "rejected"]),
  reward: z.string().trim().max(400).optional(),
});

export async function setReferralStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/referrals?status=error");
  const { error } = await db.rpc("set_referral_status", {
    p_id: input.data.id,
    p_status: input.data.status,
    p_reward: input.data.reward ?? "",
  });
  if (error) redirect("/crm/referrals?status=error");
  revalidatePath("/crm/referrals");
  redirect("/crm/referrals?status=moved");
}
