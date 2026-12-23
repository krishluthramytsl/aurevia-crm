"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function toggleCompanyFollow(form: FormData) {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("company_id"));
  if (!id.success) redirect("/portal/companies?status=error");
  const { error } = await db.rpc("toggle_company_follow", { p_company: id.data });
  if (error) redirect("/portal/companies?status=error");
  revalidatePath("/portal/companies");
  redirect("/portal/companies");
}
