"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const idSchema = z.string().uuid();

const newClientSchema = z.object({
  name: z.string().trim().min(1).max(160),
  industry: z.string().trim().max(120).optional(),
  website: z.string().trim().max(300).optional(),
  status: z.enum(["active", "prospect", "inactive"]).default("prospect"),
  location: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(4000).optional(),
});

export async function createClient(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = newClientSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/clients?status=client-error");
  const d = input.data;
  // Plain insert — RLS + column defaults populate created_by / owner.
  const { error } = await db.from("clients").insert({
    name: d.name,
    industry: d.industry || null,
    website: d.website || null,
    status: d.status,
    location: d.location || null,
    notes: d.notes || null,
  });
  if (error) redirect("/crm/clients?status=client-error");
  revalidatePath("/crm/clients");
  redirect("/crm/clients?status=client-created");
}

const newContactSchema = z.object({
  client_id: idSchema,
  name: z.string().trim().min(1).max(120),
  title: z.string().trim().max(120).optional(),
  email: z.string().trim().max(254).optional(),
  phone: z.string().trim().max(40).optional(),
  is_primary: z.coerce.boolean().optional(),
});

export async function addContact(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = newContactSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/clients?status=error");
  const d = input.data;
  const { error } = await db.from("client_contacts").insert({
    client_id: d.client_id,
    name: d.name,
    title: d.title || null,
    email: d.email || null,
    phone: d.phone || null,
    is_primary: d.is_primary ?? false,
  });
  if (error) redirect(`/crm/clients/${d.client_id}?status=contact-error`);
  revalidatePath(`/crm/clients/${d.client_id}`);
  redirect(`/crm/clients/${d.client_id}?status=contact-added`);
}

const noteSchema = z.object({
  client_id: idSchema,
  body: z.string().trim().min(1).max(4000),
});

export async function addClientNote(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = noteSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/clients?status=error");
  const d = input.data;
  const { error } = await db.from("activities").insert({
    entity_type: "client",
    entity_id: d.client_id,
    kind: "note",
    body: d.body,
  });
  if (error) redirect(`/crm/clients/${d.client_id}?status=note-error`);
  revalidatePath(`/crm/clients/${d.client_id}`);
  redirect(`/crm/clients/${d.client_id}?status=note-added`);
}
