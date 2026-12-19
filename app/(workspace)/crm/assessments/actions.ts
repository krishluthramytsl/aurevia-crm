"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  skill: z.string().trim().min(1).max(120),
  pass_score: z.coerce.number().int().min(0).max(100).optional(),
});

export async function createAssessment(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/assessments?status=error");
  const d = input.data;

  // One question per non-empty line in the textarea.
  const questions = String(form.get("questions") ?? "")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean)
    .map((prompt) => ({ prompt }));

  const { error } = await db.rpc("create_assessment", {
    p_title: d.title,
    p_skill: d.skill,
    p_pass: d.pass_score ?? 60,
    p_questions: questions,
  });
  if (error) redirect("/crm/assessments?status=error");
  revalidatePath("/crm/assessments");
  redirect("/crm/assessments?status=created");
}
