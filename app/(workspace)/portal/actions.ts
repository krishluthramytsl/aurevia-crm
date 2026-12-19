"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const nameSchema = z.object({ full_name: z.string().trim().max(120) });
const concernSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  category: z.string().trim().max(120).optional(),
  description: z.string().trim().max(4000).optional(),
});
const docSchema = z.object({
  doc_type: z.enum(["resume", "visa", "id", "offer", "other"]),
  file_name: z.string().trim().min(1).max(300),
  file_url: z.string().trim().url().max(2000),
});
const uploadSchema = z.object({
  doc_type: z.enum(["resume", "visa", "id", "offer", "other"]),
  file_name: z.string().trim().min(1).max(300),
  path: z.string().trim().min(1).max(400),
});
const messageSchema = z.object({ body: z.string().trim().min(1).max(4000) });
const taskDoneSchema = z.object({ id: z.string().uuid(), status: z.enum(["open", "in_progress", "done"]) });

export async function setMyName(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = nameSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/profile?status=error");
  const { error } = await db.rpc("set_my_name", { p_name: input.data.full_name });
  if (error) redirect("/portal/profile?status=error");
  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  redirect("/portal/profile?status=saved");
}

const enrollSchema = z.object({ service: z.string().regex(/^[a-z0-9-]+$/).max(70) });

export async function enrollInService(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = enrollSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal?status=error");
  const { error } = await db.rpc("self_enroll", { p_service: input.data.service });
  if (error) {
    const dup = error.message.includes("Already enrolled") || error.code === "23505";
    redirect(`/portal?status=${dup ? "dup" : "error"}`);
  }
  revalidatePath("/portal");
  redirect("/portal?status=enrolled");
}

const offerSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["accepted", "declined"]),
  reason: z.string().trim().max(1000).optional(),
});

export async function respondToOffer(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = offerSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/offers?status=error");
  const { error } = await db.rpc("respond_offer", {
    p_id: input.data.id,
    p_decision: input.data.decision,
    p_reason: input.data.reason ?? "",
  });
  if (error) redirect("/portal/offers?status=error");
  revalidatePath("/portal/offers");
  redirect(`/portal/offers?status=${input.data.decision}`);
}

export async function raiseConcern(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = concernSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/concerns?status=error");
  const d = input.data;
  const { error } = await db.from("concerns").insert({
    profile_id: profile.id,
    subject: d.subject,
    category: d.category || null,
    description: d.description || null,
  });
  if (error) redirect("/portal/concerns?status=error");
  revalidatePath("/portal/concerns");
  redirect("/portal/concerns?status=raised");
}

export async function addDocument(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = docSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/documents?status=error");
  const d = input.data;
  const { error } = await db.from("candidate_documents").insert({
    owner_profile: profile.id,
    uploaded_by: profile.id,
    doc_type: d.doc_type,
    file_name: d.file_name,
    file_url: d.file_url,
  });
  if (error) redirect("/portal/documents?status=error");
  revalidatePath("/portal/documents");
  redirect("/portal/documents?status=added");
}

export async function addUploadedDocument(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = uploadSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/documents?status=error");
  // Path must live under the caller's own folder (matches storage RLS).
  if (!input.data.path.startsWith(`${profile.id}/`)) redirect("/portal/documents?status=error");
  const { error } = await db.from("candidate_documents").insert({
    owner_profile: profile.id,
    uploaded_by: profile.id,
    doc_type: input.data.doc_type,
    file_name: input.data.file_name,
    file_url: input.data.path,
  });
  if (error) redirect("/portal/documents?status=error");
  revalidatePath("/portal/documents");
}

export async function sendMessage(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = messageSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/messages?status=error");
  const { error } = await db.from("messages").insert({
    candidate_id: profile.id,
    sender_id: profile.id,
    body: input.data.body,
  });
  if (error) redirect("/portal/messages?status=error");
  revalidatePath("/portal/messages");
  redirect("/portal/messages?status=sent");
}

export async function updateTaskStatus(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = taskDoneSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/tasks?status=error");
  const { error } = await db
    .from("tasks")
    .update({ status: input.data.status })
    .eq("id", input.data.id);
  if (error) redirect("/portal/tasks?status=error");
  revalidatePath("/portal/tasks");
  redirect("/portal/tasks?status=updated");
}
