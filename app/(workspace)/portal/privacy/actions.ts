"use server";
import { requireRole } from "@/lib/access";
import { CONSENT_VERSION } from "@/lib/consent";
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
  // DPDP: log each decision against the current privacy-notice version.
  const { data: { user } } = await db.auth.getUser();
  if (user) await db.from("consent_events").insert([
    { profile_id: user.id, kind: "marketing", version: CONSENT_VERSION, granted: marketing_opt_in },
    { profile_id: user.id, kind: "discoverable", version: CONSENT_VERSION, granted: discoverable },
  ]);
  revalidatePath("/portal/privacy");
  redirect("/portal/privacy?status=saved");
}
