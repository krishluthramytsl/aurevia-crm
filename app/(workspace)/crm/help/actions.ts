"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]{1,80}$/),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  category: z.string().trim().max(60).optional(),
  published: z.string().optional(),
});

export async function saveArticle(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/help?status=error");
  const { error } = await db.rpc("upsert_help_article", {
    p_slug: input.data.slug,
    p_title: input.data.title,
    p_body: input.data.body,
    p_category: input.data.category ?? "general",
    p_published: input.data.published === "on",
  });
  if (error) redirect("/crm/help?status=error");
  revalidatePath("/crm/help");
  revalidatePath("/help");
  redirect("/crm/help?status=saved");
}
