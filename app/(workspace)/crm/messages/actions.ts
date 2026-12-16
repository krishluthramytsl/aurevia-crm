"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  candidate_id: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
});

export async function sendStaffMessage(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/messages?status=error");
  const { error } = await db.from("messages").insert({
    candidate_id: input.data.candidate_id,
    sender_id: profile.id,
    body: input.data.body,
  });
  if (error) redirect(`/crm/messages/${input.data.candidate_id}?status=error`);
  revalidatePath(`/crm/messages/${input.data.candidate_id}`);
  redirect(`/crm/messages/${input.data.candidate_id}?status=sent`);
}
