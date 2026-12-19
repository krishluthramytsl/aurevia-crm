"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updatePrivacy(form: FormData) {
  const { db } = await requireRole(["user"]);
  const marketing_opt_in = form.get("marketing") === "on";
  const discoverable = form.get("find_me") === "on";
  const { error } = await db.auth.updateUser({
    data: { marketing_opt_in, discoverable, privacy_updated_at: new Date().toISOString() },
  });
  if (error) redirect("/portal/privacy?status=error");
  revalidatePath("/portal/privacy");
  redirect("/portal/privacy?status=saved");
}
