import "@/app/crm.css";
import { WorkspaceChrome } from "@/components/crm/workspace-chrome";
import { currentProfile } from "@/lib/access";

// Auth-gated, cookie-backed — never prerender.
export const dynamic = "force-dynamic";

export default async function Workspace({ children }: { children: React.ReactNode }) {
  const { db, profile } = await currentProfile();

  // Own notifications drive the bell (RLS scopes to the signed-in user).
  let unread = 0;
  let notifications: {
    id: string;
    title: string;
    body: string | null;
    link: string | null;
    read: boolean;
    created_at: string;
  }[] = [];
  try {
    const { data } = await db
      .from("notifications")
      .select("id,title,body,link,read,created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    notifications = data ?? [];
    unread = notifications.filter((n) => !n.read).length;
  } catch {
    notifications = [];
    unread = 0;
  }

  return (
    <WorkspaceChrome
      role={profile.role}
      name={profile.full_name}
      employeeId={profile.id}
      unread={unread}
      notifications={notifications}
    >
      {children}
    </WorkspaceChrome>
  );
}
