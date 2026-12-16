import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Bell } from "@/components/crm/icons";
import { markRead, markAllRead } from "./actions";

type Notice = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

function when(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default async function Inbox() {
  const { db } = await requireRole(["super_admin", "admin"]);

  // Degrade to an empty inbox if the notifications table is not applied yet.
  let notices: Notice[] = [];
  try {
    const { data, error } = await db
      .from("notifications")
      .select("id,title,body,link,read,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (!error) notices = (data as Notice[]) ?? [];
  } catch {
    notices = [];
  }

  const unread = notices.filter((n) => !n.read).length;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Inbox</h1>
          <p>Your notifications{unread ? ` — ${unread} unread` : ""}.</p>
        </div>
        {unread > 0 && (
          <form action={markAllRead}>
            <Button type="submit" className="ghost">Mark all read</Button>
          </form>
        )}
      </div>

      <div className="panel">
        {notices.length ? (
          <ul className="ws-inbox">
            {notices.map((n) => (
              <li key={n.id} className="ws-inbox-item">
                <span className="ws-inbox-ic"><Bell /></span>
                <span className="ws-inbox-body">
                  <b style={{ fontWeight: n.read ? 500 : 700 }}>
                    {!n.read && <span className="ws-badge" style={{ marginRight: "0.5rem" }}>new</span>}
                    {n.link ? <a href={n.link}>{n.title}</a> : n.title}
                  </b>
                  {n.body && <span>{n.body}</span>}
                </span>
                <span className="ws-inbox-time">{when(n.created_at)}</span>
                {!n.read && (
                  <form action={markRead} style={{ marginLeft: "0.75rem" }}>
                    <input type="hidden" name="id" value={n.id} />
                    <Button type="submit" className="ghost">Mark read</Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>No notifications yet. New activity on your leads and candidates will show up here.</p>
        )}
      </div>
    </>
  );
}
