"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav, site } from "@/lib/site";
import { Magnetic } from "@/components/motion";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountMenu } from "@/components/account-menu";

type Account = { name: string | null; role: "super_admin" | "admin" | "user" } | null;

export function SiteHeader({ account }: { account?: Account }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
      <div className="wrap bar">
        <Link className="brand" href="/" aria-label={`${site.name} home`}>
          <span className="mark">{site.name.charAt(0)}</span>
          {site.name}
        </Link>
        <nav className={open ? "open" : ""} aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
            >
              {item.label}
            </Link>
          ))}
          <ThemeToggle />
          {account ? (
            <AccountMenu name={account.name} role={account.role} />
          ) : (
            <>
              <Link className="nav-signin" href="/login">
                Sign in
              </Link>
              <Magnetic>
                <Link className="button" href="/signup">
                  Get started
                </Link>
              </Magnetic>
            </>
          )}
        </nav>
        <button
          className="nav-toggle"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
      {open && (
        <div
          className="nav-backdrop"
          aria-hidden
          onClick={() => setOpen(false)}
        />
      )}
    </header>
  );
}
