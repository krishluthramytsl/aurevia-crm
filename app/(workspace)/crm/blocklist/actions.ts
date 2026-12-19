"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const addSchema = z.object({
  kind: z.enum(["email", "phone", "domain", "ip"]),
  value: z.string().trim().min(1).max(200),
  reason: z.string().trim().max(400).optional(),
});

export async function addBlock(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = addSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/blocklist?status=error");
  const { error } = await db.rpc("add_block", {
    p_kind: input.data.kind,
    p_value: input.data.value,
    p_reason: input.data.reason ?? "",
  });
  if (error) {
    if ((error as { code?: string }).code === "23505" || error.message?.includes("blocked")) {
      redirect("/crm/blocklist?status=dupe");
    }
    redirect("/crm/blocklist?status=error");
  }
  revalidatePath("/crm/blocklist");
  redirect("/crm/blocklist?status=added");
}

export async function removeBlock(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/crm/blocklist?status=error");
  const { error } = await db.rpc("remove_block", { p_id: id.data });
  if (error) redirect("/crm/blocklist?status=error");
  revalidatePath("/crm/blocklist");
  redirect("/crm/blocklist?status=removed");
}
