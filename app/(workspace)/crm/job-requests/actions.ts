"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  client_id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(8000).optional(),
  openings: z.coerce.number().int().min(1).max(9999).default(1),
  employment_type: z.enum(["fulltime", "contract", "contract_to_hire"]).default("fulltime"),
  seniority: z.string().trim().max(60).optional(),
  work_mode: z.enum(["onsite", "hybrid", "remote"]).optional().or(z.literal("")),
  must_haves: z.string().trim().max(2000).optional(),
  nice_to_haves: z.string().trim().max(2000).optional(),
  target_budget: z.string().trim().max(120).optional(),
});

export async function createRequest(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/job-requests?status=error");
  const d = input.data;
  const { error } = await db.from("job_requests").insert({
    client_id: d.client_id || null,
    title: d.title,
    description: d.description || null,
    openings: d.openings,
    employment_type: d.employment_type,
    seniority: d.seniority || null,
    work_mode: d.work_mode || null,
    must_haves: d.must_haves || null,
    nice_to_haves: d.nice_to_haves || null,
    target_budget: d.target_budget || null,
    requested_by: profile.id,
  });
  if (error) redirect("/crm/job-requests?status=error");
  revalidatePath("/crm/job-requests");
  redirect("/crm/job-requests?status=created");
}

export async function decideRequest(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  const approve = form.get("approve") === "true";
  if (!id.success) redirect("/crm/job-requests?status=error");
  const { error } = await db.rpc("decide_job_request", { p_id: id.data, p_approve: approve });
  if (error) redirect("/crm/job-requests?status=decideerror");
  revalidatePath("/crm/job-requests");
  redirect("/crm/job-requests?status=decided");
}
