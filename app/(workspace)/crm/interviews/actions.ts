"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const scheduleSchema = z.object({
  candidate: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  mode: z.enum(["phone", "video", "onsite", "panel"]),
  scheduled_at: z.string().trim().min(1).max(40),
  location: z.string().trim().max(400).optional(),
});

export async function scheduleInterview(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = scheduleSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const d = input.data;
  const { error } = await db.rpc("schedule_interview", {
    p_candidate: d.candidate,
    p_title: d.title,
    p_mode: d.mode,
    p_when: new Date(d.scheduled_at).toISOString(),
    p_location: d.location ?? "",
  });
  if (error) redirect("/crm/interviews?status=error");
  await logEvent(db, "interview", "interview.scheduled", d.candidate, { mode: d.mode });
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=scheduled");
}

export async function setInterviewKit(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({ id: z.string().uuid(), kit: z.string().trim().max(4000).optional() }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const { error } = await db.rpc("set_interview_kit", { p_id: input.data.id, p_kit: input.data.kit ?? "" });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}

export async function recordDebrief(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    id: z.string().uuid(),
    debrief: z.string().trim().max(4000).optional(),
    outcome: z.union([z.enum(["proceed", "hold", "reject"]), z.literal("")]).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const { error } = await db.rpc("record_debrief", { p_id: input.data.id, p_debrief: input.data.debrief ?? "", p_outcome: input.data.outcome ?? "" });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}

export async function proposeSlots(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/interviews?status=error");
  // Collect the datetime-local slot inputs, keep valid ones as ISO strings.
  const times = form.getAll("slot")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .map((v) => new Date(v))
    .filter((d) => !Number.isNaN(d.getTime()))
    .map((d) => d.toISOString());
  if (!times.length) redirect("/crm/interviews?status=error");
  const { error } = await db.rpc("propose_interview_slots", { p_interview: id.data, p_times: times });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=slots");
}

export async function setInterviewStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), status: z.enum(["scheduled", "completed", "cancelled", "no_show"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/interviews?status=error");
  const { error } = await db.rpc("set_interview_status", { p_id: input.data.id, p_status: input.data.status });
  if (error) redirect("/crm/interviews?status=error");
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}

export async function addPanelist(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().parse(form.get("id"));
  const member = z.string().uuid().parse(form.get("member"));
  const panel_role = z.enum(["lead", "panelist", "observer"]).catch("panelist").parse(form.get("panel_role"));
  await db.from("interview_panel").upsert({ interview_id: id, member, panel_role });
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}

export async function removePanelist(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().parse(form.get("id"));
  const member = z.string().uuid().parse(form.get("member"));
  await db.from("interview_panel").delete().eq("interview_id", id).eq("member", member);
  revalidatePath("/crm/interviews");
  redirect("/crm/interviews?status=updated");
}
