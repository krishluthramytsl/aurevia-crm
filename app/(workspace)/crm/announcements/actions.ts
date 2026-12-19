"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
  audience: z.enum(["candidates", "staff", "all"]),
  link: z.string().trim().max(400).optional(),
});

export async function broadcast(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/announcements?status=error");
  const { error } = await db.rpc("broadcast_announcement", {
    p_title: input.data.title,
    p_body: input.data.body,
    p_audience: input.data.audience,
    p_link: input.data.link ?? "",
  });
  if (error) redirect("/crm/announcements?status=error");
  revalidatePath("/crm/announcements");
  redirect("/crm/announcements?status=sent");
}
