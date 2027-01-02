"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";

const back = "/portal/profile#background";
function s(form: FormData, k: string) { return String(form.get(k) ?? "").trim(); }
function nOrNull(form: FormData, k: string) { const v = s(form, k); return v === "" ? null : Number(v); }

export async function addExperience(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  await db.from("candidate_experiences").insert({
    candidate: profile.id,
    company: s(form, "company").slice(0, 160),
    title: s(form, "title").slice(0, 160),
    start_date: s(form, "start_date") || null,
    end_date: s(form, "end_date") || null,
    is_current: form.has("is_current"),
    summary: s(form, "summary").slice(0, 2000) || null,
  });
  revalidatePath(back);
}

export async function addEducation(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  await db.from("candidate_educations").insert({
    candidate: profile.id,
    institution: s(form, "institution").slice(0, 160),
    degree: s(form, "degree").slice(0, 120) || null,
    field: s(form, "field").slice(0, 120) || null,
    start_year: nOrNull(form, "start_year"),
    end_year: nOrNull(form, "end_year"),
    grade: s(form, "grade").slice(0, 60) || null,
  });
  revalidatePath(back);
}

export async function addSkill(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const term_id = s(form, "term_id");
  const level = ["beginner", "intermediate", "advanced", "expert"].includes(s(form, "level")) ? s(form, "level") : "intermediate";
  if (term_id) await db.from("candidate_skills").upsert({ candidate: profile.id, term_id, level, years: nOrNull(form, "years") });
  revalidatePath(back);
}

export async function addLanguage(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const name = s(form, "name").slice(0, 60);
  const proficiency = ["basic", "conversational", "professional", "native"].includes(s(form, "proficiency")) ? s(form, "proficiency") : "professional";
  if (name) await db.from("candidate_languages").upsert({ candidate: profile.id, name, proficiency });
  revalidatePath(back);
}

export async function addCertification(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  await db.from("candidate_certifications").insert({
    candidate: profile.id,
    name: s(form, "name").slice(0, 160),
    issuer: s(form, "issuer").slice(0, 120) || null,
    year: nOrNull(form, "year"),
    url: s(form, "url").slice(0, 500) || null,
  });
  revalidatePath(back);
}

// Deletes are RLS-guarded to the caller's own rows.
export async function deleteRow(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const table = s(form, "table");
  const allowed: Record<string, string> = {
    experience: "candidate_experiences",
    education: "candidate_educations",
    certification: "candidate_certifications",
  };
  if (allowed[table]) await db.from(allowed[table]).delete().eq("id", s(form, "id")).eq("candidate", profile.id);
  else if (table === "skill") await db.from("candidate_skills").delete().eq("term_id", s(form, "id")).eq("candidate", profile.id);
  else if (table === "language") await db.from("candidate_languages").delete().eq("name", s(form, "id")).eq("candidate", profile.id);
  revalidatePath(back);
}

export async function saveNotificationPrefs(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  await db.from("notification_prefs").upsert({
    profile_id: profile.id,
    email_enabled: form.has("email_enabled"),
    in_app_enabled: form.has("in_app_enabled"),
    job_alerts: form.has("job_alerts"),
    application_updates: form.has("application_updates"),
    message_alerts: form.has("message_alerts"),
    updated_at: new Date().toISOString(),
  });
  revalidatePath("/portal/profile");
}
