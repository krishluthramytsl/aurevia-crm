import { requireRole } from "@/lib/access";

// DPDP data-principal right to access: export the signed-in user's own data as JSON.
export async function GET() {
  const { db, profile } = await requireRole(["user"]);
  const { data: userData } = await db.auth.getUser();

  // Each query is scoped to the user by RLS; wrap so a missing table never fails the whole export.
  async function safe<T>(p: PromiseLike<{ data: T | null }>): Promise<T | null> {
    try {
      const { data } = await p;
      return data ?? null;
    } catch {
      return null;
    }
  }

  const [notifications, preferences, applications, savedJobs] = await Promise.all([
    safe(db.from("notifications").select("title,body,link,created_at").eq("profile_id", profile.id).limit(1000)),
    safe(db.from("job_preferences").select("*").eq("candidate", profile.id).maybeSingle()),
    safe(db.from("job_applications").select("job_title,status,created_at").eq("applicant", profile.id).limit(1000)),
    safe(db.from("saved_jobs").select("job_id,created_at").eq("candidate", profile.id).limit(1000)),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    account: {
      id: profile.id,
      email: userData.user?.email ?? null,
      full_name: profile.full_name ?? null,
      metadata: userData.user?.user_metadata ?? {},
    },
    notifications,
    job_preferences: preferences,
    applications,
    saved_jobs: savedJobs,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-data-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
