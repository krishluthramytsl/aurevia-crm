"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  role_title: z.string().trim().min(1).max(160),
  company: z.string().trim().max(160).optional(),
  city: z.string().trim().max(120).optional(),
  ctc: z.coerce.number().min(0).max(100000000),
  experience_years: z.coerce.number().min(0).max(60).optional(),
});

export async function submitSalary(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/salaries?status=error");
  const d = input.data;
  const { error } = await db.rpc("submit_salary", {
    p_role: d.role_title,
    p_company: d.company ?? "",
    p_city: d.city ?? "",
    p_ctc: d.ctc,
    p_experience: d.experience_years ?? null,
  });
  if (error) redirect("/portal/salaries?status=error");
  revalidatePath("/portal/salaries");
  redirect("/portal/salaries?status=sent");
}
