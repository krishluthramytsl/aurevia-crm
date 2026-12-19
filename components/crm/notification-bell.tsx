"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "@/components/crm/icons";
import { markAllNotificationsRead } from "@/app/(workspace)/notifications-actions";

export type Notification = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

export function NotificationBell({
  unread,
  items,
}: {
  unread: number;
  items: Notification[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="ws-notif" ref={ref}>
      <button
        type="button"
        className="ws-iconbtn"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell />
        {unread > 0 && <span className="dot">{unread}</span>}
      </button>
      {open && (
        <div className="ws-notif-panel" role="menu">
          <div className="ws-notif-head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <form action={markAllNotificationsRead}>
                <button type="submit" className="ws-notif-clear">Mark all read</button>
              </form>
            )}
          </div>
          <div className="ws-notif-list">
            {items.length ? (
              items.map((n) => {
                const inner = (
                  <>
                    <span className="t">{n.title}</span>
                    {n.body && <span className="b">{n.body}</span>}
                    <span className="d">{new Date(n.created_at).toLocaleString()}</span>
                  </>
                );
                return n.link ? (
                  <Link key={n.id} href={n.link} className={`ws-notif-item${n.read ? "" : " unread"}`} onClick={() => setOpen(false)} role="menuitem">
                    {inner}
                  </Link>
                ) : (
                  <div key={n.id} className={`ws-notif-item${n.read ? "" : " unread"}`}>{inner}</div>
                );
              })
            ) : (
              <p className="ws-notif-empty">No notifications yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
