"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const setSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["verified", "rejected"]),
  note: z.string().trim().max(2000).optional(),
});

export async function setVerification(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = setSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/verifications?status=error");
  const { error } = await db.rpc("set_verification", {
    p_id: input.data.id,
    p_status: input.data.status,
    p_note: input.data.note ?? "",
  });
  if (error) redirect("/crm/verifications?status=error");
  revalidatePath("/crm/verifications");
  redirect(`/crm/verifications?status=${input.data.status}`);
}

const recSchema = z.object({
  candidate_id: z.string().uuid(),
  author_name: z.string().trim().min(1).max(200),
  author_title: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1).max(4000),
});

export async function addRecommendation(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = recSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/verifications?status=error");
  const d = input.data;
  const { error } = await db.rpc("add_recommendation", {
    p_candidate: d.candidate_id,
    p_author_name: d.author_name,
    p_author_title: d.author_title ?? "",
    p_body: d.body,
  });
  if (error) redirect("/crm/verifications?status=error");
  revalidatePath("/crm/verifications");
  redirect("/crm/verifications?status=recommended");
}
