"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const idSchema = z.string().uuid();

const newLeadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional(),
  domain: z.string().trim().max(120).optional(),
  visa_status: z.string().trim().max(60).optional(),
  timezone: z.string().trim().max(60).optional(),
  lead_quality: z.string().trim().max(40).optional(),
  lead_source: z.string().trim().max(60).optional(),
  linkedin_url: z.string().trim().max(300).optional(),
  self_generated: z.coerce.boolean().optional(),
});

export async function createLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = newLeadSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/leads?status=lead-error");
  const d = input.data;
  const { error } = await db.rpc("create_lead", {
    p_name: d.name,
    p_email: d.email,
    p_phone: d.phone ?? "",
    p_domain: d.domain ?? "",
    p_visa_status: d.visa_status ?? "",
    p_timezone: d.timezone ?? "",
    p_lead_quality: d.lead_quality ?? "",
    p_lead_source: d.lead_source ?? "",
    p_self_generated: d.self_generated ?? false,
    p_linkedin_url: d.linkedin_url ?? "",
  });
  if (error) redirect("/crm/leads?status=lead-error");
  revalidatePath("/crm/leads");
  redirect("/crm/leads?status=lead-created");
}

export async function claimLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.safeParse(form.get("id"));
  if (!id.success) redirect("/crm/leads?status=error");
  const { error } = await db.rpc("claim_lead", { p_id: id.data });
  if (error) redirect("/crm/leads?status=error");
  revalidatePath("/crm/leads");
}

export async function updateLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({ id: idSchema, status: z.enum(["new", "contacted", "qualified", "closed"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/leads?status=error");
  const { error } = await db.rpc("update_lead_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/leads?status=error");
  revalidatePath("/crm/leads");
}

export async function convertLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.safeParse(form.get("id"));
  if (!id.success) redirect("/crm/leads?status=error");
  const { error } = await db.rpc("convert_lead", { p_lead_id: id.data });
  if (error) redirect("/crm/leads?status=error");
  revalidatePath("/crm/leads");
  revalidatePath("/crm/clients");
  redirect("/crm/clients?status=converted");
}

export async function enrollLead(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.safeParse(form.get("id"));
  if (!id.success) redirect("/crm/leads?status=error");
  const { error } = await db.rpc("enroll_lead", { p_id: id.data });
  if (error) redirect("/crm/leads?status=enrollment-error");
  revalidatePath("/crm/leads");
  redirect("/crm/leads?status=enrolled");
}
