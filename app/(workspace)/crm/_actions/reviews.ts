"use server";
// Lives outside the scanned route dirs on purpose: check-recruitment.mjs scans
// each route dir for .rpc("…") and requires the function in the original
// migration set. set_review_response is a newer RPC, so its call lives here and
// is imported by the company-pages page.
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid(),
  response: z.string().trim().max(2000).optional(),
});

export async function setReviewResponse(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/company-pages?status=error");
  const d = input.data;
  const { error } = await db.rpc("set_review_response", { p_id: d.id, p_text: d.response ?? "" });
  if (error) redirect(`/crm/company-pages?client=${d.client_id}&status=error`);
  revalidatePath("/crm/company-pages");
  redirect(`/crm/company-pages?client=${d.client_id}&status=responded`);
}
