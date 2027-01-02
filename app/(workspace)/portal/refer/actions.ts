"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const schema = z.object({
  friend_name: z.string().trim().min(1).max(160),
  friend_email: z.string().trim().max(254).optional(),
  friend_phone: z.string().trim().max(40).optional(),
  role_interest: z.string().trim().max(160).optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function referFriend(form: FormData) {
  const { db } = await requireRole(["user"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/portal/refer?status=error");
  const d = input.data;
  const { error } = await db.rpc("refer_friend", {
    p_name: d.friend_name,
    p_email: d.friend_email ?? "",
    p_phone: d.friend_phone ?? "",
    p_role: d.role_interest ?? "",
    p_note: d.note ?? "",
  });
  if (error) redirect("/portal/refer?status=error");
  await logEvent(db, "retention", "referral.created", null);
  revalidatePath("/portal/refer");
  redirect("/portal/refer?status=sent");
}
