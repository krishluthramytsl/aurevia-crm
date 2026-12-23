"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({ name: z.string().trim().min(1).max(160), about: z.string().trim().max(4000).optional() });

export async function createGroup(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/groups?status=error");
  const { error } = await db.rpc("create_group", { p_name: input.data.name, p_about: input.data.about ?? "" });
  if (error) redirect("/crm/groups?status=error");
  revalidatePath("/crm/groups");
  redirect("/crm/groups?status=created");
}
