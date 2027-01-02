"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export async function chooseSlot(form: FormData) {
  const { db } = await requireRole(["user"]);
  const id = z.string().uuid().safeParse(form.get("slot_id"));
  if (!id.success) redirect("/portal/interviews?status=error");
  const { error } = await db.rpc("choose_interview_slot", { p_slot: id.data });
  if (error) redirect("/portal/interviews?status=error");
  revalidatePath("/portal/interviews");
  redirect("/portal/interviews?status=chosen");
}
