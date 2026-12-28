"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function setQuickStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const d = z
    .object({ id: z.string().uuid(), status: z.enum(["new", "contacted", "closed"]) })
    .parse(Object.fromEntries(form));
  const { error } = await db.from("quick_applications").update({ status: d.status }).eq("id", d.id);
  revalidatePath("/crm/quick-apply");
  redirect("/crm/quick-apply?status=" + (error ? "error" : "updated"));
}
