"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const uuid = z.string().uuid();

export async function mergeCandidates(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const into = String(form.get("into") ?? "");
  const ids = String(form.get("ids") ?? "").split(",").filter(Boolean);
  if (!uuid.safeParse(into).success || ids.length < 2) redirect("/crm/duplicates?status=error");
  const others = ids.filter((id) => id !== into && uuid.safeParse(id).success);
  if (!others.length) redirect("/crm/duplicates?status=error");
  for (const from of others) {
    const { error } = await db.rpc("merge_candidates", { p_from: from, p_into: into });
    if (error) redirect("/crm/duplicates?status=error");
  }
  revalidatePath("/crm/duplicates");
  redirect("/crm/duplicates?status=merged");
}
