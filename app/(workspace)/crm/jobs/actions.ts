"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { stages } from "../applications/stages";
import { z } from "zod";

const idSchema = z.string().uuid();
const optionalRate = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().min(0).max(99999999),
).optional();

const newJobSchema = z.object({
  client_id: idSchema,
  title: z.string().trim().min(1).max(200),
  location: z.string().trim().max(160).optional(),
  employment_type: z.enum(["fulltime", "contract", "contract_to_hire"]).default("fulltime"),
  openings: z.coerce.number().int().min(0).max(9999).default(1),
  min_rate: optionalRate,
  max_rate: optionalRate,
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  description: z.string().trim().max(8000).optional(),
})
  // Pay-transparency: every new role must publish a band (at least a min rate),
  // and a max, when given, must not be below the min.
  .refine((d) => d.min_rate != null && d.min_rate > 0, { path: ["min_rate"] })
  .refine((d) => d.max_rate == null || d.min_rate == null || d.max_rate >= d.min_rate, { path: ["max_rate"] });

export async function createJob(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = newJobSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/jobs?status=job-error");
  const d = input.data;
  // Plain insert — RLS + column defaults populate created_by / owner.
  const { error } = await db.from("job_orders").insert({
    client_id: d.client_id,
    title: d.title,
    location: d.location || null,
    employment_type: d.employment_type,
    openings: d.openings,
    min_rate: d.min_rate ?? null,
    max_rate: d.max_rate ?? null,
    priority: d.priority,
    description: d.description || null,
  });
  if (error) redirect("/crm/jobs?status=job-error");
  revalidatePath("/crm/jobs");
  redirect("/crm/jobs?status=job-created");
}

export async function setJobQuestions(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const qs = String(form.get("questions") ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
  const { error } = await db.rpc("set_job_questions", { p_job: id, p_qs: qs });
  revalidatePath(`/crm/jobs/${id}`);
  revalidatePath("/jobs");
  redirect(`/crm/jobs/${id}?status=` + (error ? "status-error" : "questions-saved"));
}

export async function setJobFeatured(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const on = form.get("on") === "1";
  const { error } = await db.rpc("set_job_featured", { p_job: id, p_on: on });
  revalidatePath(`/crm/jobs/${id}`);
  revalidatePath("/jobs");
  redirect(`/crm/jobs/${id}?status=` + (error ? "status-error" : "featured-saved"));
}

export async function setJobConfidential(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const on = form.get("on") === "1";
  const { error } = await db.rpc("set_job_confidential", { p_job: id, p_on: on });
  revalidatePath(`/crm/jobs/${id}`);
  revalidatePath("/jobs");
  redirect(`/crm/jobs/${id}?status=` + (error ? "status-error" : "confidential-saved"));
}

export async function setReferralBonus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({ id: idSchema, bonus: z.coerce.number().int().min(0).max(100000000) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/jobs?status=error");
  const { error } = await db.from("job_orders").update({ referral_bonus: input.data.bonus || null }).eq("id", input.data.id);
  if (error) redirect(`/crm/jobs/${input.data.id}?status=status-error`);
  revalidatePath(`/crm/jobs/${input.data.id}`);
  revalidatePath("/jobs");
  redirect(`/crm/jobs/${input.data.id}?status=bonus-saved`);
}

export async function updateJobStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z
    .object({ id: idSchema, status: z.enum(["open", "on_hold", "filled", "closed"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/jobs?status=error");
  const { error } = await db.from("job_orders").update({ status: input.data.status }).eq("id", input.data.id);
  if (error) redirect(`/crm/jobs/${input.data.id}?status=status-error`);
  revalidatePath(`/crm/jobs/${input.data.id}`);
  redirect(`/crm/jobs/${input.data.id}?status=status-updated`);
}
export async function publishJob(form: FormData) {
  const { db } = await requireRole(["admin","super_admin"]);
  const { id, summary } = z.object({id:idSchema,summary:z.string().trim().max(4000)}).parse(Object.fromEntries(form));
  const { error } = await db.from("job_orders").update({public_summary:summary || null}).eq("id",id).select("id").single();
  revalidatePath("/jobs");
  redirect("/crm/jobs/"+id+"?status="+(error?"status-error":"status-updated"));
}

export async function reviewApplication(form: FormData) {
  const { db } = await requireRole(["admin","super_admin"]);
  const d = z.object({
    job:idSchema, applicant:idSchema, revision:z.coerce.number().int().nonnegative(),
    status:z.enum(stages),
    feedback:z.string().trim().max(1000)
  }).parse(Object.fromEntries(form));
  const { error } = await db.rpc("review_application", {
    p_job:d.job, p_applicant:d.applicant, p_revision:d.revision, p_status:d.status, p_feedback:d.feedback
  });
  revalidatePath("/portal/applications");
  revalidatePath("/crm/jobs/"+d.job);
  revalidatePath("/crm/applications");
  const status = error ? "review-error" : "reviewed";
  if (form.get("inbox")==="1") {
    const params = new URLSearchParams({status});
    for (const key of ["stage","q","days","page"]) {
      const value = form.get(key);
      if (typeof value==="string" && value) params.set(key,value.slice(0,100));
    }
    redirect("/crm/applications?"+params);
  }
  redirect("/crm/jobs/"+d.job+"?status="+status);
}

export async function setJobSkill(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const term_id = idSchema.parse(form.get("term_id"));
  const weight = z.coerce.number().int().min(1).max(5).catch(1).parse(form.get("weight"));
  await db.from("job_skills").upsert({ job_order_id: id, term_id, weight, required: form.get("required") === "1" });
  revalidatePath(`/crm/jobs/${id}`);
  redirect(`/crm/jobs/${id}?status=skill-saved`);
}

export async function removeJobSkill(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const term_id = idSchema.parse(form.get("term_id"));
  await db.from("job_skills").delete().eq("job_order_id", id).eq("term_id", term_id);
  revalidatePath(`/crm/jobs/${id}`);
  redirect(`/crm/jobs/${id}?status=skill-saved`);
}

export async function addTeamMember(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const member = idSchema.parse(form.get("member"));
  const team_role = z.enum(["owner", "recruiter", "coordinator", "hiring_manager"]).catch("recruiter").parse(form.get("team_role"));
  await db.from("hiring_team").upsert({ job_order_id: id, member, team_role });
  revalidatePath(`/crm/jobs/${id}`);
  redirect(`/crm/jobs/${id}?status=team-saved`);
}

export async function removeTeamMember(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = idSchema.parse(form.get("id"));
  const member = idSchema.parse(form.get("member"));
  await db.from("hiring_team").delete().eq("job_order_id", id).eq("member", member);
  revalidatePath(`/crm/jobs/${id}`);
  redirect(`/crm/jobs/${id}?status=team-saved`);
}
