"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/login/actions";

function initials(name: string | null) {
  if (!name) return "A";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "A";
}

export function AccountMenu({
  name,
  role,
}: {
  name: string | null;
  role: "super_admin" | "admin" | "user" | "employer";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isStaff = role === "admin" || role === "super_admin";
  const isEmployer = role === "employer";
  const dash = isStaff ? "/crm" : isEmployer ? "/employer" : "/portal";
  const profileHref = isStaff ? "/crm/profile" : isEmployer ? "/employer" : "/portal/profile";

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
    <div className="account-menu" ref={ref}>
      <button
        type="button"
        className="avatar-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
      >
        {initials(name)}
      </button>
      {open && (
        <div className="account-dropdown" role="menu">
          <div className="account-head">
            <strong>{name || "Your account"}</strong>
            <span>{isStaff ? "Staff" : "Candidate"}</span>
          </div>
          <Link role="menuitem" href={dash}>{isStaff ? "Open CRM" : "My portal"}</Link>
          {isStaff && <Link role="menuitem" href="/portal">Candidate portal (preview)</Link>}
          <Link role="menuitem" href={profileHref}>My profile</Link>
          <form action={signOut}>
            <button type="submit" role="menuitem" className="account-signout">Sign out</button>
          </form>
        </div>
      )}
    </div>
  );
}
