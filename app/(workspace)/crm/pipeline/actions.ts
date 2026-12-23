"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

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
  revalidatePath("/crm/pipeline");
  redirect("/crm/pipeline?status=moved");
}
