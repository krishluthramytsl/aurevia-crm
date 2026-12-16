"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({ full_name: z.string().trim().max(120) });

export async function setMyName(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/profile?status=error");
  const { error } = await db.rpc("set_my_name", { p_name: input.data.full_name });
  if (error) redirect("/crm/profile?status=error");
  revalidatePath("/crm/profile");
  redirect("/crm/profile?status=saved");
}
