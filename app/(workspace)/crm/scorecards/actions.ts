"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  interview: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  recommendation: z.enum(["strong_yes", "yes", "maybe", "no", "strong_no"]),
  strengths: z.string().trim().max(2000).optional(),
  concerns: z.string().trim().max(2000).optional(),
});

export async function submitScorecard(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/scorecards?status=error");
  const { error } = await db.rpc("submit_scorecard", {
    p_interview: input.data.interview,
    p_rating: input.data.rating,
    p_recommendation: input.data.recommendation,
    p_strengths: input.data.strengths ?? "",
    p_concerns: input.data.concerns ?? "",
  });
  if (error) redirect("/crm/scorecards?status=error");
  revalidatePath("/crm/scorecards");
  redirect("/crm/scorecards?status=saved");
}
