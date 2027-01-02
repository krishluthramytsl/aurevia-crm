"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const STAGES = ["submitted", "screening", "interview", "offer", "placed", "rejected"] as const;

const schema = z.object({
  id: z.string().uuid(),
  stage: z.enum(STAGES),
  reason: z.string().trim().max(500).optional(),
});

export async function moveStage(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/pipeline?status=error");
  const { id, stage, reason } = input.data;
  // Human-review gate: a rejection is a human decision and must carry a reason.
  if (stage === "rejected" && !reason) redirect("/crm/pipeline?status=needreason");

  const patch: { stage: string; notes?: string } = { stage };
  if (stage === "rejected" && reason) {
    const { data: cur } = await db.from("submissions").select("notes").eq("id", id).maybeSingle();
    const prev = (cur as { notes?: string | null } | null)?.notes ?? "";
    patch.notes = `${prev ? prev + "\n" : ""}[rejected] ${reason}`.slice(0, 4000);
  }
  const { error } = await db.from("submissions").update(patch).eq("id", id);
  if (error) redirect("/crm/pipeline?status=error");
  await logEvent(db, "pipeline", "pipeline.stage_changed", id, { stage });
  revalidatePath("/crm/pipeline");
  redirect("/crm/pipeline?status=moved");
}

const bulkSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
  stage: z.enum(STAGES),
  reason: z.string().trim().max(500).optional(),
});

export async function bulkMove(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = bulkSchema.safeParse({
    ids: form.getAll("ids"),
    stage: form.get("stage"),
    reason: form.get("reason") ?? undefined,
  });
  if (!input.success) redirect("/crm/pipeline?status=none");
  const { ids, stage, reason } = input.data;
  // Same human-review gate as single moves: a bulk rejection needs a reason.
  if (stage === "rejected" && !reason) redirect("/crm/pipeline?status=needreason");

  if (stage === "rejected" && reason) {
    // Append the reason to each submission's notes, preserving prior notes.
    const { data: cur } = await db.from("submissions").select("id,notes").in("id", ids);
    const prevById = new Map(((cur as { id: string; notes: string | null }[]) ?? []).map((r) => [r.id, r.notes ?? ""]));
    for (const id of ids) {
      const prev = prevById.get(id) ?? "";
      const notes = `${prev ? prev + "\n" : ""}[rejected] ${reason}`.slice(0, 4000);
      const { error } = await db.from("submissions").update({ stage, notes }).eq("id", id);
      if (error) redirect("/crm/pipeline?status=error");
    }
  } else {
    const { error } = await db.from("submissions").update({ stage }).in("id", ids);
    if (error) redirect("/crm/pipeline?status=error");
  }
  revalidatePath("/crm/pipeline");
  redirect(`/crm/pipeline?status=bulk&n=${ids.length}`);
}
