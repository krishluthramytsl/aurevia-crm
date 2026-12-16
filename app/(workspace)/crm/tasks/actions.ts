"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const taskSchema = z.object({
  task_type: z.enum(["general", "support", "resume"]).default("general"),
  audience: z.enum(["candidate", "admin_it_hr"]).default("candidate"),
  category: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  due_date: z.string().trim().max(20).optional(),
  send_to: z.string().trim().max(200).optional(),
  assigned_profile: z.string().uuid().optional().or(z.literal("")),
});

export async function createTask(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const input = taskSchema.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/crm/tasks/new?status=error");
  const d = input.data;
  const { error } = await db.from("tasks").insert({
    task_type: d.task_type,
    audience: d.audience,
    category: d.category || null,
    title: d.title,
    description: d.description || null,
    priority: d.priority,
    due_date: d.due_date || null,
    send_to: d.send_to || null,
    assigned_profile: d.assigned_profile || null,
    created_by: profile.id,
  });
  if (error) redirect("/crm/tasks/new?status=error");
  revalidatePath("/crm/tasks/new");
  redirect("/crm/tasks/new?status=created");
}
