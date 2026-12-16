"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const concernSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  category: z.string().trim().max(120).optional(),
  description: z.string().trim().max(4000).optional(),
});

export async function submitConcern(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = concernSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/concerns?status=error");
  const d = input.data;
  const { error } = await db.from("concerns").insert({
    profile_id: profile.id,
    subject: d.subject,
    category: d.category || null,
    description: d.description || null,
  });
  if (error) redirect("/crm/concerns?status=error");
  revalidatePath("/crm/concerns");
  redirect("/crm/concerns?status=raised");
}
