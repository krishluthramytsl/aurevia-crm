"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const requestSchema = z.object({
  kind: z.enum(["email", "phone", "identity", "education", "employment"]),
  evidence: z.string().trim().max(2000).optional(),
});

export async function requestVerification(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = requestSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/verify?status=error");
  const { error } = await db.rpc("request_verification", {
    p_kind: input.data.kind,
    p_evidence: input.data.evidence ?? "",
  });
  if (error) redirect("/portal/verify?status=error");
  revalidatePath("/portal/verify");
  redirect("/portal/verify?status=requested");
}
