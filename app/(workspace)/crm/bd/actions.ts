"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const STAGES = ["new", "contacted", "demo", "trial", "proposal", "won", "lost"] as const;

const createSchema = z.object({
  company_name: z.string().trim().min(1).max(200),
  industry: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  company_size: z.string().trim().max(60).optional(),
  source: z.string().trim().max(120).optional(),
  score: z.preprocess(v => v === "" ? undefined : v, z.coerce.number().int().min(0).max(100).optional()),
});

export async function createCompanyLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/bd?status=error");
  const d = input.data;
  const { error } = await db.rpc("create_company_lead", {
    p_company: d.company_name,
    p_industry: d.industry || null,
    p_city: d.city || null,
    p_size: d.company_size || null,
    p_source: d.source || null,
    p_score: d.score ?? null,
  });
  if (error) redirect("/crm/bd?status=error");
  revalidatePath("/crm/bd");
  redirect("/crm/bd?status=created");
}

const stageSchema = z.object({
  id: z.string().uuid(),
  stage: z.enum(STAGES),
});

export async function setLeadStage(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = stageSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/bd?status=error");
  const d = input.data;
  const { error } = await db.rpc("set_lead_stage", {
    p_id: d.id,
    p_stage: d.stage,
  });
  if (error) redirect("/crm/bd?status=error");
  revalidatePath("/crm/bd");
  redirect("/crm/bd?status=moved");
}

const contactSchema = z.object({
  lead: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  title: z.string().trim().max(120).optional(),
  email: z.string().trim().max(200).email().or(z.literal("")).optional(),
  contact: z.string().uuid().optional(),
  phone: z.string().trim().max(60).optional(),
});

export async function saveLeadContact(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = contactSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/bd?status=error");
  const d = input.data;
  const { error } = await db.rpc(d.contact ? "update_lead_contact" : "add_lead_contact", {
    ...(d.contact ? { p_id: d.contact } : {}),
    p_lead: d.lead,
    p_name: d.name,
    p_title: d.title || null,
    p_email: d.email || null,
    p_phone: d.phone || null,
  });
  if (error) redirect("/crm/bd?status=error");
  revalidatePath("/crm/bd");
  redirect("/crm/bd?status=contact");
}
