"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["unlock", "message", "assessment", "boost", "ai"]),
});

const adjustSchema = z.object({
  wallet: z.string().uuid(),
  delta: z.coerce.number().int(),
  reason: z.string().trim().max(200).optional(),
});

export async function createWallet(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/credits?status=error");
  const { error } = await db.rpc("create_wallet", {
    p_name: input.data.name,
    p_kind: input.data.kind,
  });
  if (error) redirect("/crm/credits?status=error");
  revalidatePath("/crm/credits");
  redirect("/crm/credits?status=created");
}

export async function adjustCredits(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = adjustSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/credits?status=error");
  if (input.data.delta === 0) redirect("/crm/credits?status=error");
  const { error } = await db.rpc("adjust_credits", {
    p_wallet: input.data.wallet,
    p_delta: input.data.delta,
    p_reason: input.data.reason ?? "",
  });
  if (error) {
    if (error.message?.includes("Insufficient balance")) {
      redirect("/crm/credits?status=insufficient");
    }
    redirect("/crm/credits?status=error");
  }
  revalidatePath("/crm/credits");
  redirect("/crm/credits?status=adjusted");
}
