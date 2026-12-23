"use server";
import { requireRole } from "@/lib/access";
import { redirect } from "next/navigation";

// "This wasn't me" lockdown: revoke every session for this account everywhere.
export async function signOutEverywhere() {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  await db.auth.signOut({ scope: "global" });
  redirect("/login?status=loggedout");
}
