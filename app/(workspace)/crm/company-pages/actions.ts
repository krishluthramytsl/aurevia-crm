"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const pageSchema = z.object({
  client_id: z.string().uuid(),
  about: z.string().trim().max(5000).optional(),
  culture: z.string().trim().max(5000).optional(),
  benefits: z.string().trim().max(5000).optional(),
  website: z.string().trim().max(500).url().regex(/^https?:\/\//i).or(z.literal("")).optional(),
  published: z.boolean(),
});

export async function upsertCompanyPage(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = pageSchema.safeParse({
    ...Object.fromEntries(form),
    published: form.get("published") === "on",
  });
  if (!input.success) redirect("/crm/company-pages?status=error");
  const d = input.data;
  const { error } = await db.rpc("upsert_company_page", {
    p_client: d.client_id,
    p_about: d.about ?? "",
    p_culture: d.culture ?? "",
    p_benefits: d.benefits ?? "",
    p_website: d.website ?? "",
    p_published: d.published,
  });
  if (error) redirect(`/crm/company-pages?client=${d.client_id}&status=error`);
  revalidatePath("/crm/company-pages");
  redirect(`/crm/company-pages?client=${d.client_id}&status=saved`);
}

const reviewSchema = z.object({
  client_id: z.string().uuid(),
  author_name: z.string().trim().min(1).max(200),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(200).optional(),
  body: z.string().trim().max(5000).optional(),
});

export async function addCompanyReview(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = reviewSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/company-pages?status=error");
  const d = input.data;
  const { error } = await db.rpc("add_company_review", {
    p_client: d.client_id,
    p_author: d.author_name,
    p_rating: d.rating,
    p_title: d.title ?? "",
    p_body: d.body ?? "",
  });
  if (error) redirect(`/crm/company-pages?client=${d.client_id}&status=error`);
  revalidatePath("/crm/company-pages");
  redirect(`/crm/company-pages?client=${d.client_id}&status=reviewed`);
}

const statusSchema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid(),
  status: z.enum(["pending", "published", "rejected"]),
});

export async function setReviewStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = statusSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/company-pages?status=error");
  const d = input.data;
  const { error } = await db.rpc("set_review_status", {
    p_id: d.id,
    p_status: d.status,
  });
  if (error) redirect(`/crm/company-pages?client=${d.client_id}&status=error`);
  revalidatePath("/crm/company-pages");
  redirect(`/crm/company-pages?client=${d.client_id}&status=moderated`);
}
