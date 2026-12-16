"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const toggle = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(70),
  published: z.enum(["true", "false"]),
});

// Flip a service's published flag from the Service Catalog tab. Super-admin only.
export async function toggleService(form: FormData) {
  const { db } = await requireRole(["super_admin"]);
  const parsed = toggle.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/crm/settings?tab=services&status=error");
  const { error } = await db
    .from("services")
    .update({ published: parsed.data.published === "true" })
    .eq("slug", parsed.data.slug);
  if (error) redirect("/crm/settings?tab=services&status=error");
  updateTag("services");
  revalidatePath("/crm/settings");
  redirect("/crm/settings?tab=services&status=saved");
}
