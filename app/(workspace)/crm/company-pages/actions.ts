"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().trim().min(1).max(160),
  about: z.string().trim().max(4000).optional(),
  website: z.string().trim().max(300).optional(),
});

export async function createCompany(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/company-pages?status=error");
  const d = input.data;
  const { error } = await db.rpc("create_company_page", { p_name: d.name, p_about: d.about ?? "", p_website: d.website ?? "" });
  if (error) redirect("/crm/company-pages?status=error");
  revalidatePath("/crm/company-pages");
  redirect("/crm/company-pages?status=created");
}

export async function postUpdate(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("company_id"));
  const body = z.string().trim().min(1).max(4000).safeParse(form.get("body"));
  if (!id.success || !body.success) redirect("/crm/company-pages?status=error");
  const { error } = await db.rpc("post_company_update", { p_company: id.data, p_body: body.data });
  if (error) redirect("/crm/company-pages?status=error");
  revalidatePath("/crm/company-pages");
  redirect("/crm/company-pages?status=posted");
}
