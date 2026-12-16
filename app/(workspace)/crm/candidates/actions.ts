"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const candidateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  contact: z.string().trim().max(40).optional(),
  secondary_phone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(254).optional(),
  gender: z.string().trim().max(20).optional(),
  dob: z.string().trim().max(20).optional(),
  join_date: z.string().trim().max(20).optional(),
  domain: z.string().trim().max(120).optional(),
});

export async function createCandidate(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = candidateSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/candidates/enroll?status=error");
  const d = input.data;
  const { error } = await db.from("candidates").insert({
    name: d.name,
    contact: d.contact || null,
    secondary_phone: d.secondary_phone || null,
    email: d.email ? d.email.toLowerCase() : null,
    gender: d.gender || null,
    dob: d.dob || null,
    join_date: d.join_date || null,
    domain: d.domain || null,
    sales_owner: profile.id,
    created_by: profile.id,
  });
  if (error) redirect("/crm/candidates/enroll?status=error");
  revalidatePath("/crm/candidates");
  redirect("/crm/candidates?status=enrolled");
}
