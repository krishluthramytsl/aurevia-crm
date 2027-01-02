"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const sendSchema = z.object({
  candidate: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  compensation: z.string().trim().max(120).optional(),
  location: z.string().trim().max(160).optional(),
  start_date: z.string().trim().max(20).optional(),
  details: z.string().trim().max(4000).optional(),
  expires_at: z.string().trim().max(20).optional(),
});

export async function sendOffer(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = sendSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/offers?status=error");
  const d = input.data;
  const { error } = await db.rpc("send_offer", {
    p_candidate: d.candidate,
    p_title: d.title,
    p_compensation: d.compensation ?? "",
    p_location: d.location ?? "",
    p_start: d.start_date || null,
    p_details: d.details ?? "",
    p_expires: d.expires_at || null,
  });
  if (error) redirect("/crm/offers?status=error");
  revalidatePath("/crm/offers");
  redirect("/crm/offers?status=sent");
}

export async function respondCounter(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    id: z.string().uuid(),
    action: z.enum(["revise", "decline"]),
    compensation: z.string().trim().max(120).optional(),
    note: z.string().trim().max(2000).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/offers?status=error");
  const { error } = await db.rpc("respond_counter", {
    p_offer: input.data.id,
    p_action: input.data.action,
    p_comp: input.data.compensation ?? "",
    p_note: input.data.note ?? "",
  });
  if (error) redirect("/crm/offers?status=error");
  revalidatePath("/crm/offers");
  redirect("/crm/offers?status=counter-handled");
}
