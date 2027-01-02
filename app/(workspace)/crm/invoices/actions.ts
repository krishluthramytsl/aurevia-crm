"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const uuid = z.string().uuid();
const uuidOrEmpty = z.union([uuid, z.literal("")]).optional();

export async function createInvoice(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    client_id: uuidOrEmpty,
    number: z.string().trim().min(1).max(60),
    due_on: z.string().trim().max(20).optional(),
    notes: z.string().trim().max(2000).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/invoices?status=error");
  const { error } = await db.from("invoices").insert({
    client_id: input.data.client_id || null,
    number: input.data.number,
    due_on: input.data.due_on || null,
    notes: input.data.notes || null,
  });
  redirect("/crm/invoices?status=" + (error ? "error" : "invoice-saved"));
}

export async function addInvoiceLine(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    invoice_id: uuid,
    placement_id: uuidOrEmpty,
    description: z.string().trim().min(1).max(300),
    quantity: z.coerce.number().min(0).max(100000),
    unit_rate: z.coerce.number().min(0).max(100000000),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/invoices?status=error");
  await db.from("invoice_lines").insert({
    invoice_id: input.data.invoice_id,
    placement_id: input.data.placement_id || null,
    description: input.data.description,
    quantity: input.data.quantity,
    unit_rate: input.data.unit_rate,
  });
  revalidatePath("/crm/invoices");
  redirect("/crm/invoices?status=invoice-saved");
}

export async function setInvoiceStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = uuid.parse(form.get("id"));
  const status = z.enum(["draft", "sent", "paid", "void"]).parse(form.get("status"));
  await db.from("invoices").update({ status }).eq("id", id);
  revalidatePath("/crm/invoices");
  redirect("/crm/invoices?status=invoice-saved");
}

export async function addRateCard(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    client_id: uuidOrEmpty,
    role_title: z.string().trim().min(1).max(160),
    bill_rate: z.coerce.number().min(0).max(100000000),
    pay_rate: z.union([z.coerce.number().min(0).max(100000000), z.literal("")]).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/invoices?status=error");
  await db.from("rate_cards").insert({
    client_id: input.data.client_id || null,
    role_title: input.data.role_title,
    bill_rate: input.data.bill_rate,
    pay_rate: input.data.pay_rate === "" || input.data.pay_rate == null ? null : input.data.pay_rate,
  });
  revalidatePath("/crm/invoices");
  redirect("/crm/invoices?status=rate-saved");
}
