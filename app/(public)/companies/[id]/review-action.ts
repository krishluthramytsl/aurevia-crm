"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  page_id: z.string().uuid(),
  client_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(200).optional(),
  body: z.string().trim().max(2000).optional(),
});

// Candidate submits an anonymous review. The RPC verifies they were placed at
// this company before accepting, and the review starts pending for moderation.
export async function submitReview(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/companies");
  const d = input.data;
  const { error } = await db.rpc("submit_company_review", {
    p_client: d.client_id,
    p_rating: d.rating,
    p_title: d.title ?? "",
    p_body: d.body ?? "",
  });
  revalidatePath(`/companies/${d.page_id}`);
  redirect(`/companies/${d.page_id}?review=${error ? "denied" : "thanks"}#reviews`);
}
