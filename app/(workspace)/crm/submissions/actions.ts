"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const STAGES = ["submitted", "screening", "interview", "offer", "rejected", "placed"] as const;

const newSubmissionSchema = z.object({
  candidate_id: z.string().uuid(),
  job_order_id: z.string().uuid(),
  rate: z.coerce.number().min(0).max(100000000).optional(),
  notes: z.string().trim().max(4000).optional(),
  consent: z.string().optional(),
});

const advanceSchema = z.object({
  id: z.string().uuid(),
  stage: z.enum(STAGES),
});

const shareDocSchema = z.object({
  submission_id: z.string().uuid(),
  label: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2000),
});

// Staff shares a document link with the client on a submission (definer RPC
// resolves the client and writes submission_shared_docs).
export async function shareDoc(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = shareDocSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/submissions?status=error");
  const { submission_id, label, url } = input.data;
  const { error } = await db.rpc("share_submission_doc", { p_submission: submission_id, p_label: label, p_url: url });
  if (error) redirect(`/crm/submissions/history?id=${submission_id}&status=docerror`);
  revalidatePath("/crm/submissions/history");
  redirect(`/crm/submissions/history?id=${submission_id}&status=shared`);
}

// Supabase embedded to-one resources may arrive as an object or a 1-element array.
function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

export async function createSubmission(form: FormData) {
  const { db, profile } = await requireRole(["admin", "super_admin"]);
  const input = newSubmissionSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/submissions?status=error");
  const d = input.data;
  // Right-to-represent: refuse to submit without recorded candidate permission.
  if (d.consent !== "on") redirect("/crm/submissions?status=consent");
  const { error } = await db.from("submissions").insert({
    candidate_id: d.candidate_id,
    job_order_id: d.job_order_id,
    rate: d.rate ?? null,
    notes: d.notes || null,
    stage: "submitted",
    submitted_by: profile.id,
    consent_to_represent: true,
    consent_at: new Date().toISOString(),
  });
  if (error) {
    // 23505 = unique_violation on unique(job_order_id, candidate_id)
    if ((error as { code?: string }).code === "23505") redirect("/crm/submissions?status=dupe");
    redirect("/crm/submissions?status=error");
  }
  await logEvent(db, "pipeline", "submission.created", d.candidate_id, { job_order_id: d.job_order_id });
  revalidatePath("/crm/analytics");
  revalidatePath("/crm/submissions");
  redirect("/crm/submissions?status=created");
}

export async function advanceStage(form: FormData) {
  const { db, profile } = await requireRole(["admin", "super_admin"]);
  const input = advanceSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/submissions?status=error");
  const { id, stage } = input.data;

  const { error: upErr } = await db.from("submissions").update({ stage }).eq("id", id);
  if (upErr) redirect("/crm/submissions?status=error");
  await logEvent(db, "pipeline", "pipeline.stage_changed", id, { stage });

  if (stage === "placed") {
    // Pull the submission + its job's client so we can seed an active placement.
    const { data: sub } = await db
      .from("submissions")
      .select("candidate_id,job_order_id,rate,job:job_orders(client_id)")
      .eq("id", id)
      .maybeSingle();
    if (sub) {
      const job = one<{ client_id?: string | null }>(sub.job);
      // Skip if a placement already exists for this submission.
      const { data: existing } = await db
        .from("placements")
        .select("id")
        .eq("submission_id", id)
        .maybeSingle();
      if (!existing) {
        await db.from("placements").insert({
          submission_id: id,
          candidate_id: sub.candidate_id,
          job_order_id: sub.job_order_id,
          client_id: job?.client_id ?? null,
          status: "active",
          bill_rate: sub.rate ?? null,
          created_by: profile.id,
        });
        await logEvent(db, "revenue", "placement.created", id, { job_order_id: sub.job_order_id });
      }
      revalidatePath("/crm/placements");
    }
  }

  revalidatePath("/crm/analytics");
  revalidatePath("/crm/submissions");
  redirect(`/crm/submissions?status=moved`);
}
