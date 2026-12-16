import "@/app/crm.css";
import { WorkspaceChrome } from "@/components/crm/workspace-chrome";
import { currentProfile } from "@/lib/access";

// Auth-gated, cookie-backed — never prerender.
export const dynamic = "force-dynamic";

export default async function Workspace({ children }: { children: React.ReactNode }) {
  const { db, profile } = await currentProfile();

  // Live unread count: own notifications for staff, incoming messages for candidates.
  let unread = 0;
  try {
    if (profile.role === "user") {
      const { count } = await db
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("candidate_id", profile.id)
        .eq("read", false)
        .neq("sender_id", profile.id);
      unread = count ?? 0;
    } else {
      const { count } = await db
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("read", false);
      unread = count ?? 0;
    }
  } catch {
    unread = 0;
  }

  return (
    <WorkspaceChrome role={profile.role} name={profile.full_name} employeeId={profile.id} unread={unread}>
      {children}
    </WorkspaceChrome>
  );
}
