"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const STAGES = ["submitted", "screening", "interview", "offer", "placed", "rejected"] as const;

const schema = z.object({
  id: z.string().uuid(),
  stage: z.enum(STAGES),
});

export async function moveStage(form: FormData) {
  const { db } = await requireRole(["super_admin", "admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/pipeline?status=error");
  const { error } = await db.from("submissions").update({ stage: input.data.stage }).eq("id", input.data.id);
  if (error) redirect("/crm/pipeline?status=error");
  revalidatePath("/crm/pipeline");
  redirect("/crm/pipeline?status=moved");
}
