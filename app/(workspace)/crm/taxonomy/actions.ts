"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const addSchema = z.object({
  kind: z.enum(["role_family", "skill", "city", "industry"]),
  name: z.string().trim().min(1).max(120),
});

const toggleSchema = z.object({
  id: z.string().uuid(),
  active: z.enum(["true", "false"]),
});

export async function addTerm(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = addSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/taxonomy?status=error");
  const { error } = await db.rpc("add_term", {
    p_kind: input.data.kind,
    p_name: input.data.name,
    p_parent: null,
  });
  if (error) {
    if ((error as { code?: string }).code === "23505" || error.message?.includes("already")) {
      redirect("/crm/taxonomy?status=dupe");
    }
    redirect("/crm/taxonomy?status=error");
  }
  revalidatePath("/crm/taxonomy");
  redirect("/crm/taxonomy?status=added");
}

export async function toggleTerm(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = toggleSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/taxonomy?status=error");
  const { error } = await db.rpc("set_term_active", {
    p_id: input.data.id,
    p_active: input.data.active === "true",
  });
  if (error) redirect("/crm/taxonomy?status=error");
  revalidatePath("/crm/taxonomy");
  redirect("/crm/taxonomy?status=moved");
}
