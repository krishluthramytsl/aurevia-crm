"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  offer: z.string().uuid().optional(),
  candidate: z.string().uuid(),
  title: z.string().trim().max(200).optional(),
  join_date: z.string().trim().max(20).optional(),
});

const setSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "confirmed", "joined", "no_show", "backed_out"]),
  join_date: z.string().trim().max(20).optional(),
});

export async function createJoining(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/joining?status=error");
  const { error } = await db.rpc("create_joining", {
    p_offer: input.data.offer ?? null,
    p_candidate: input.data.candidate,
    p_title: input.data.title ?? "",
    p_date: input.data.join_date || null,
  });
  if (error) redirect("/crm/joining?status=error");
  revalidatePath("/crm/joining");
  redirect("/crm/joining?status=created");
}

export async function setJoining(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = setSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/joining?status=error");
  const { error } = await db.rpc("set_joining", {
    p_id: input.data.id,
    p_status: input.data.status,
    p_date: input.data.join_date || null,
  });
  if (error) redirect("/crm/joining?status=error");
  revalidatePath("/crm/joining");
  redirect("/crm/joining?status=moved");
}
