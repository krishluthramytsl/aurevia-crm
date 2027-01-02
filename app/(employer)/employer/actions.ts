"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

async function myClientId(db: Awaited<ReturnType<typeof requireRole>>["db"], uid: string) {
  const { data } = await db.from("clients").select("id").eq("employer_profile", uid).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

export async function updateCompany(form: FormData) {
  const { db, profile } = await requireRole(["employer"]);
  const d = z
    .object({ name: z.string().trim().min(1).max(160), website: z.string().trim().max(200).optional(), location: z.string().trim().max(160).optional() })
    .safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/employer?status=error");
  const { error } = await db
    .from("clients")
    .update({ name: d.data.name, website: d.data.website || null, location: d.data.location || null })
    .eq("employer_profile", profile.id);
  redirect("/employer?status=" + (error ? "error" : "company-saved"));
}

export async function postRole(form: FormData) {
  const { db, profile } = await requireRole(["employer"]);
  const d = z
    .object({
      title: z.string().trim().min(1).max(200),
      description: z.string().trim().max(8000).optional(),
      openings: z.coerce.number().int().min(1).max(9999).default(1),
      employment_type: z.enum(["fulltime", "contract", "contract_to_hire"]).default("fulltime"),
      seniority: z.string().trim().max(60).optional(),
      work_mode: z.enum(["onsite", "hybrid", "remote"]).optional().or(z.literal("")),
      must_haves: z.string().trim().max(2000).optional(),
      target_budget: z.string().trim().max(120).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/employer/post?status=error");
  const clientId = await myClientId(db, profile.id);
  if (!clientId) redirect("/employer/post?status=error");
  const v = d.data;
  const { error } = await db.from("job_requests").insert({
    client_id: clientId,
    title: v.title,
    description: v.description || null,
    openings: v.openings,
    employment_type: v.employment_type,
    seniority: v.seniority || null,
    work_mode: v.work_mode || null,
    must_haves: v.must_haves || null,
    target_budget: v.target_budget || null,
    requested_by: profile.id,
  });
  if (error) redirect("/employer/post?status=error");
  revalidatePath("/employer");
  redirect("/employer/post?status=submitted");
}

export async function reviewSubmission(form: FormData) {
  const { db } = await requireRole(["employer"]);
  const d = z
    .object({
      id: z.string().uuid(),
      decision: z.enum(["pending", "shortlisted", "interview", "declined"]),
      rating: z.coerce.number().int().min(0).max(5).optional(),
      feedback: z.string().trim().max(2000).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/employer/submissions?status=error");
  const { error } = await db.rpc("employer_review_submission", {
    p_id: d.data.id,
    p_decision: d.data.decision,
    p_rating: d.data.rating ?? 0,
    p_feedback: d.data.feedback ?? "",
  });
  revalidatePath("/employer/submissions");
  redirect("/employer/submissions?status=" + (error ? "error" : "saved"));
}

export async function inviteMember(form: FormData) {
  const { db } = await requireRole(["employer"]);
  const d = z.object({
    email: z.string().trim().email().max(200),
    company_role: z.enum(["admin", "recruiter", "viewer"]).default("recruiter"),
  }).safeParse(Object.fromEntries(form));
  if (!d.success) redirect("/employer?status=error");
  const { data, error } = await db.rpc("invite_company_member", { p_email: d.data.email, p_role: d.data.company_role });
  revalidatePath("/employer");
  redirect("/employer?status=" + (error ? "error" : data === false ? "invite-unknown" : "invite-sent"));
}

export async function removeMember(form: FormData) {
  const { db, profile } = await requireRole(["employer"]);
  const member = z.string().uuid().parse(form.get("member"));
  const clientId = await myClientId(db, profile.id);
  if (clientId) await db.from("company_members").delete().eq("client_id", clientId).eq("member", member);
  revalidatePath("/employer");
  redirect("/employer?status=invite-sent");
}
