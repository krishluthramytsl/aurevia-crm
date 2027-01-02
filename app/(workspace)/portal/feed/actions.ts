"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logEvent } from "@/lib/events";

const ROLES = ["user", "admin", "super_admin"] as const;

export async function createPost(form: FormData) {
  const { db, profile } = await requireRole([...ROLES]);
  const body = z.string().trim().min(1).max(4000).safeParse(form.get("body"));
  if (!body.success) redirect("/portal/feed?status=error");
  const { error } = await db.from("posts").insert({ author: profile.id, body: body.data });
  if (error) redirect("/portal/feed?status=error");
  await logEvent(db, "retention", "feed.post_created", profile.id);
  revalidatePath("/portal/feed");
  redirect("/portal/feed?status=posted");
}

export async function toggleReaction(form: FormData) {
  const { db } = await requireRole([...ROLES]);
  const id = z.string().uuid().safeParse(form.get("post_id"));
  if (!id.success) redirect("/portal/feed?status=error");
  const { error } = await db.rpc("toggle_reaction", { p_post: id.data });
  if (error) redirect("/portal/feed?status=error");
  revalidatePath("/portal/feed");
  redirect("/portal/feed");
}

export async function repost(form: FormData) {
  const { db, profile } = await requireRole([...ROLES]);
  const id = z.string().uuid().safeParse(form.get("post_id"));
  const body = z.string().trim().max(4000).optional().safeParse(form.get("body") ?? undefined);
  if (!id.success || !body.success) redirect("/portal/feed?status=error");
  // A repost is a post with repost_of set; an empty quote falls back to a label.
  const { error } = await db.from("posts").insert({
    author: profile.id,
    repost_of: id.data,
    body: body.data && body.data.length ? body.data : "Reposted",
  });
  if (error) redirect("/portal/feed?status=error");
  revalidatePath("/portal/feed");
  redirect("/portal/feed?status=reposted");
}

export async function reportPost(form: FormData) {
  const { db, profile } = await requireRole([...ROLES]);
  const id = z.string().uuid().safeParse(form.get("post_id"));
  const reason = z.string().trim().max(500).optional().safeParse(form.get("reason") ?? undefined);
  if (!id.success || !reason.success) redirect("/portal/feed?status=error");
  const { error } = await db.from("post_reports").insert({
    post_id: id.data,
    reporter: profile.id,
    reason: reason.data && reason.data.length ? reason.data : null,
  });
  if (error) redirect("/portal/feed?status=error");
  revalidatePath("/portal/feed");
  redirect("/portal/feed?status=reported");
}

export async function addComment(form: FormData) {
  const { db, profile } = await requireRole([...ROLES]);
  const id = z.string().uuid().safeParse(form.get("post_id"));
  const body = z.string().trim().min(1).max(2000).safeParse(form.get("body"));
  if (!id.success || !body.success) redirect("/portal/feed?status=error");
  const { error } = await db.from("post_comments").insert({ post_id: id.data, author: profile.id, body: body.data });
  if (error) redirect("/portal/feed?status=error");
  revalidatePath("/portal/feed");
  redirect("/portal/feed?status=commented");
}
