"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const addSchema = z.object({
  kind: z.enum(["role_family", "skill", "city", "industry"]),
  name: z.string().trim().min(1).max(120),
  parent: z.string().uuid().optional().or(z.literal("")),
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
    p_parent: input.data.parent || null,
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

export async function renameTerm(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const d = z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(120) }).safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/crm/taxonomy?status=error");
  const { error } = await db.rpc("rename_term", { p_id: d.data.id, p_name: d.data.name });
  revalidatePath("/crm/taxonomy");
  redirect("/crm/taxonomy?status=" + (error ? "error" : "moved"));
}

export async function setSynonyms(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const d = z.object({ id: z.string().uuid(), synonyms: z.string().max(1000).optional() }).safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/crm/taxonomy?status=error");
  const list = (d.data.synonyms ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 30);
  const { error } = await db.rpc("set_term_synonyms", { p_id: d.data.id, p_syn: list });
  revalidatePath("/crm/taxonomy");
  redirect("/crm/taxonomy?status=" + (error ? "error" : "moved"));
}

export async function mergeTerm(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const d = z.object({ from: z.string().uuid(), into: z.string().uuid() }).safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/crm/taxonomy?status=error");
  const { error } = await db.rpc("merge_term", { p_from: d.data.from, p_into: d.data.into });
  revalidatePath("/crm/taxonomy");
  redirect("/crm/taxonomy?status=" + (error ? "error" : "merged"));
}
