"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const TAG = "[DEMO]";

const CLIENTS = [
  { name: `${TAG} Northwind Staffing`, industry: "Information Technology", location: "Remote" },
  { name: `${TAG} Acme Health Systems`, industry: "Healthcare", location: "Hyderabad" },
];

const JOBS = [
  { title: `${TAG} Senior React Developer`, location: "Remote", employment_type: "contract", openings: 2, min_rate: 60, max_rate: 85 },
  { title: `${TAG} Data Engineer`, location: "Bengaluru", employment_type: "fulltime", openings: 1, min_rate: 40, max_rate: 60 },
  { title: `${TAG} QA Automation Lead`, location: "Pune", employment_type: "contract_to_hire", openings: 1, min_rate: 45, max_rate: 65 },
];

const CANDS = [
  { name: `${TAG} Priya Sharma`, email: "demo.priya@example.test", contact: "+91 90000 00001" },
  { name: `${TAG} Rahul Verma`, email: "demo.rahul@example.test", contact: "+91 90000 00002" },
  { name: `${TAG} Aisha Khan`, email: "demo.aisha@example.test", contact: "+91 90000 00003" },
];

export async function seedDemo() {
  const { db, profile } = await requireRole(["super_admin", "admin"]);

  const { data: client, error: clientErr } = await db
    .from("clients")
    .insert(CLIENTS.map((c) => ({ ...c, status: "active", created_by: profile.id })))
    .select("id")
    .limit(1);
  if (clientErr) redirect("/crm/demo-data?status=error");
  const clientId = (client as { id: string }[])?.[0]?.id;

  let jobIds: string[] = [];
  if (clientId) {
    const { data: jobs, error: jobErr } = await db
      .from("job_orders")
      .insert(JOBS.map((j) => ({ ...j, client_id: clientId, created_by: profile.id })))
      .select("id");
    if (jobErr) redirect("/crm/demo-data?status=error");
    jobIds = (jobs as { id: string }[] | null)?.map((j) => j.id) ?? [];
  }

  const { data: cands, error: candErr } = await db
    .from("candidates")
    .insert(CANDS.map((c) => ({ ...c, created_by: profile.id })))
    .select("id");
  if (candErr) redirect("/crm/demo-data?status=error");
  const candIds = (cands as { id: string }[] | null)?.map((c) => c.id) ?? [];

  // Demo submissions so the pipeline/placements views have data. Cascade-deleted
  // with the demo jobs on purge.
  if (jobIds.length && candIds.length) {
    const now = new Date().toISOString();
    const subs = [
      { job_order_id: jobIds[0], candidate_id: candIds[0], stage: "submitted" },
      { job_order_id: jobIds[0], candidate_id: candIds[1], stage: "screening" },
      jobIds[1] && candIds[2] ? { job_order_id: jobIds[1], candidate_id: candIds[2], stage: "interview" } : null,
    ].filter(Boolean) as { job_order_id: string; candidate_id: string; stage: string }[];
    await db.from("submissions").insert(
      subs.map((s) => ({ ...s, submitted_by: profile.id, consent_to_represent: true, consent_at: now }))
    );
  }

  revalidatePath("/crm/demo-data");
  redirect("/crm/demo-data?status=seeded");
}

export async function purgeDemo() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { error } = await db.rpc("purge_demo_data");
  if (error) redirect("/crm/demo-data?status=error");
  revalidatePath("/crm/demo-data");
  redirect("/crm/demo-data?status=purged");
}
