"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const submitSchema = z.object({
  assessment: z.string().uuid(),
  score: z.string().trim().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().max(100)),
});

export async function submitAssessment(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = submitSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/assessments?status=error");
  const d = input.data;
  const { error } = await db.rpc("submit_assessment", {
    p_assessment: d.assessment,
    p_answers: { self_score: d.score },
    p_score: d.score,
  });
  if (error) redirect("/portal/assessments?status=error");
  revalidatePath("/portal/assessments");
  redirect("/portal/assessments?status=submitted");
}
