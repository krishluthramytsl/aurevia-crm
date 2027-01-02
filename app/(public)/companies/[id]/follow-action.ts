"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

// Toggle the signed-in candidate's follow on a company. requireRole redirects
// an unauthenticated visitor to sign in.
export async function toggleFollow(form: FormData) {
  const { db } = await requireRole(["user"]);
  const parsed = z.object({ page_id: z.string().uuid(), client_id: z.string().uuid() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/companies");
  const { page_id, client_id } = parsed.data;
  const { data, error } = await db.rpc("toggle_company_follow", { p_client: client_id });
  revalidatePath(`/companies/${page_id}`);
  redirect(`/companies/${page_id}?follow=${error ? "err" : data ? "on" : "off"}`);
}
