"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({ reason: z.string().trim().max(1000).optional(), confirm: z.string() });

export async function requestDeletion(form: FormData) {
  const { db, profile } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success || input.data.confirm !== "DELETE") redirect("/portal/delete-account?status=confirm");
  const { error } = await db
    .from("deletion_requests")
    .upsert({ profile_id: profile.id, reason: input.data.reason || null, status: "pending" }, { onConflict: "profile_id" });
  if (error) redirect("/portal/delete-account?status=error");
  revalidatePath("/portal/delete-account");
  redirect("/portal/delete-account?status=submitted");
}
