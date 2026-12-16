"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function setRole(form: FormData) {
  const { db } = await requireRole(["super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), role: z.enum(["super_admin", "admin", "user"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/users?status=error");
  const { error } = await db.rpc("admin_set_role", { p_id: input.data.id, p_role: input.data.role });
  redirect(error ? "/crm/users?status=error" : "/crm/users?status=saved");
}

export async function setActive(form: FormData) {
  const { db } = await requireRole(["super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), active: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/users?status=error");
  const { error } = await db.rpc("admin_set_active", {
    p_id: input.data.id,
    p_active: input.data.active === "true",
  });
  if (error) redirect("/crm/users?status=error");
  revalidatePath("/crm/users");
  redirect("/crm/users?status=saved");
}
