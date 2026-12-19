"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const registerSchema = z.object({ event: z.string().uuid() });

export async function registerForEvent(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = registerSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/events?status=error");
  const { error } = await db.rpc("register_event", { p_event: input.data.event });
  if (error) redirect("/portal/events?status=error");
  revalidatePath("/portal/events");
  revalidatePath("/crm/events");
  redirect("/portal/events?status=registered");
}
