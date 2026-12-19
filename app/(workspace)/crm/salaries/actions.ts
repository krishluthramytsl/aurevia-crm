"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "published", "rejected"]),
});

export async function moderateSalary(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/salaries?status=error");
  const { error } = await db.rpc("moderate_salary", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/salaries?status=error");
  revalidatePath("/crm/salaries");
  redirect("/crm/salaries?status=moved");
}
