"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  event_type: z.enum(["walk_in", "campus", "virtual", "hiring_day", "open_house"]),
  starts_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  venue: z.string().trim().max(200).optional(),
  link: z.union([z.literal(""), z.string().trim().url().max(500).regex(/^https?:\/\//i)]).optional(),
  roles: z.string().trim().max(2000).optional(),
  openings: z.preprocess((v) => v === "" ? undefined : v, z.coerce.number().int().min(0).max(100000).optional()),
});

export async function createEvent(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = createSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/events?status=error");
  const d = input.data;
  const starts = new Date(d.starts_at + ":00+05:30");
  if (!Number.isFinite(starts.getTime()) || starts.getTime() <= Date.now()) redirect("/crm/events?status=time");
  const { error } = await db.rpc("create_event", {
    p_title: d.title,
    p_type: d.event_type,
    p_starts: starts.toISOString(),
    p_venue: d.venue ?? "",
    p_link: d.link ?? "",
    p_roles: d.roles ?? "",
    p_openings: d.openings ?? null,
  });
  if (error) redirect("/crm/events?status=error");
  revalidatePath("/crm/events");
  revalidatePath("/portal/events");
  redirect("/crm/events?status=created");
}

const publishSchema = z.object({
  id: z.string().uuid(),
  published: z.enum(["true", "false"]),
});

export async function togglePublish(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = publishSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/events?status=error");
  const { error } = await db.rpc("publish_event", {
    p_id: input.data.id,
    p_published: input.data.published === "true",
  });
  if (error) redirect("/crm/events?status=error");
  revalidatePath("/crm/events");
  revalidatePath("/portal/events");
  redirect(`/crm/events?status=${input.data.published === "true" ? "published" : "unpublished"}`);
}

const regStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["registered", "arrived", "no_show"]),
});

export async function setRegistrationStatus(form: FormData) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const input = regStatusSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/events?status=error");
  const { error } = await db.rpc("set_registration_status", {
    p_id: input.data.id,
    p_status: input.data.status,
  });
  if (error) redirect("/crm/events?status=error");
  revalidatePath("/crm/events");
  revalidatePath("/portal/events");
  redirect("/crm/events?status=updated");
}
