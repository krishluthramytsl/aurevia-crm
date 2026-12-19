"use server";
import { requireRole } from "@/lib/access";
import { config } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const inviteSchema = z.object({
  full_name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).toLowerCase(),
  role: z.enum(["super_admin", "admin", "user"]),
});

export type InviteState = { ok?: string; tempPassword?: string; error?: string } | null;

// Super admin creates a staff/candidate account directly (no email needed).
// Returns a one-time temporary password to hand over; the person changes it after signing in.
export async function inviteStaff(_prev: InviteState, form: FormData): Promise<InviteState> {
  const { db } = await requireRole(["super_admin"]);
  const input = inviteSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Check the name, email and role." };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { error: "Server key not configured. Set SUPABASE_SECRET_KEY in the deployment env." };

  const { url } = config();
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const tempPassword = randomBytes(12).toString("base64url") + "aA1!";

  const { data, error } = await admin.auth.admin.createUser({
    email: input.data.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: input.data.full_name },
  });
  if (error || !data.user) {
    return { error: error?.message.includes("already") ? "That email already has an account." : "Could not create the account." };
  }
  // Trigger creates the profile; set the name (service key bypasses RLS) and the role.
  await admin.from("profiles").update({ full_name: input.data.full_name }).eq("id", data.user.id);
  if (input.data.role !== "user") {
    await db.rpc("admin_set_role", { p_id: data.user.id, p_role: input.data.role });
  }
  revalidatePath("/crm/users");
  return { ok: input.data.email, tempPassword };
}

export async function setRole(form: FormData) {
  const { db } = await requireRole(["super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), role: z.enum(["super_admin", "admin", "user"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/users?status=error");
  const { error } = await db.rpc("admin_set_role", { p_id: input.data.id, p_role: input.data.role });
  redirect(error ? "/crm/users?status=error" : "/crm/users?status=saved");
}

export async function setActive(form: FormData) {
  const { db } = await requireRole(["super_admin"]);
  const input = z
    .object({ id: z.string().uuid(), active: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/users?status=error");
  const { error } = await db.rpc("admin_set_active", {
    p_id: input.data.id,
    p_active: input.data.active === "true",
  });
  if (error) redirect("/crm/users?status=error");
  revalidatePath("/crm/users");
  redirect("/crm/users?status=saved");
}
