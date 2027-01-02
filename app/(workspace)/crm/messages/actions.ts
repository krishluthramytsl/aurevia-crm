"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const uuidOrEmpty = z.union([z.string().uuid(), z.literal("")]).optional();

const schema = z.object({
  candidate_id: z.string().uuid(),
  body: z.string().trim().max(4000).optional(),
  job_order_id: uuidOrEmpty,
  template_id: uuidOrEmpty,
  attach_label: z.string().trim().max(200).optional(),
  attach_url: z.string().trim().max(1000).optional(),
});

export async function sendStaffMessage(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/messages?status=error");
  const { candidate_id, job_order_id, template_id } = input.data;
  const job = job_order_id ? job_order_id : null;
  const qs = job ? `&job=${job}` : "";

  // Body comes from the textarea, or falls back to the chosen template.
  let body = input.data.body?.trim() ?? "";
  if (!body && template_id) {
    const { data: tpl } = await db.from("message_templates").select("body").eq("id", template_id).maybeSingle();
    body = ((tpl as { body: string } | null)?.body ?? "").trim();
  }
  if (!body) redirect(`/crm/messages/${candidate_id}?status=error${qs}`);

  const { data: inserted, error } = await db.from("messages").insert({
    candidate_id,
    sender_id: profile.id,
    body,
    job_order_id: job,
  }).select("id").single();
  if (error) redirect(`/crm/messages/${candidate_id}?status=error${qs}`);

  // Optional attachment (label + url) rides along with the message.
  const label = input.data.attach_label?.trim();
  const url = input.data.attach_url?.trim();
  if (label && url && inserted?.id) {
    await db.from("message_attachments").insert({ message_id: inserted.id, label, url });
  }
  await logEvent(db, "messaging", "messaging.sent", candidate_id, job ? { job_order_id: job } : {});
  revalidatePath(`/crm/messages/${candidate_id}`);
  redirect(`/crm/messages/${candidate_id}?status=sent${qs}`);
}
