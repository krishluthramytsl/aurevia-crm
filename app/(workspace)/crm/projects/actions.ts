"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  project_type: z.enum(["job", "client", "talent_pool", "campus"]),
  target_hires: z.preprocess((v) => v === "" ? undefined : v, z.coerce.number().int().min(0).max(100000).optional()),
});

export async function createProject(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/projects?status=error");
  const d = input.data;
  const { error } = await db.rpc("create_project", {
    p_name: d.name,
    p_type: d.project_type,
    p_target: d.target_hires ?? null,
  });
  if (error) redirect("/crm/projects?status=error");
  revalidatePath("/crm/projects");
  redirect("/crm/projects?status=created");
}

const addSchema = z.object({
  project: z.string().uuid(),
  candidate: z.string().uuid(),
});

export async function addProjectCandidate(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = addSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/projects?status=error");
  const d = input.data;
  const { error } = await db.rpc("add_project_candidate", {
    p_project: d.project,
    p_candidate: d.candidate,
  });
  if (error) {
    const dupe = error.code === "23505" || /already in project/i.test(error.message);
    redirect(`/crm/projects/${d.project}?status=${dupe ? "dupe" : "error"}`);
  }
  revalidatePath(`/crm/projects/${d.project}`);
  redirect(`/crm/projects/${d.project}?status=added`);
}

const STAGES = ["sourced", "contacted", "interested", "screening", "submitted", "offer", "joined"] as const;

const moveSchema = z.object({
  id: z.string().uuid(),
  project: z.string().uuid(),
  stage: z.enum(STAGES),
});

export async function moveProjectCandidate(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = moveSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/projects?status=error");
  const d = input.data;
  const { error } = await db.rpc("move_project_candidate", {
    p_id: d.id,
    p_stage: d.stage,
  });
  if (error) redirect(`/crm/projects/${d.project}?status=error`);
  revalidatePath(`/crm/projects/${d.project}`);
  redirect(`/crm/projects/${d.project}?status=moved`);
}

export async function setProjectStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = z.object({
    project: z.string().uuid(),
    status: z.enum(["active", "paused", "closed"]),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/projects?status=error");
  const { project, status } = input.data;
  const { error } = await db.rpc("set_project_status", { p_id: project, p_status: status });
  revalidatePath("/crm/projects");
  revalidatePath(`/crm/projects/${project}`);
  redirect(`/crm/projects/${project}?status=${error ? "error" : "updated"}`);
}
