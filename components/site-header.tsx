"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { nav, site } from "@/lib/site";
import { Magnetic } from "@/components/motion";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountMenu } from "@/components/account-menu";
import { Arrow } from "@/components/icons";

type Account = { name: string | null; role: "super_admin" | "admin" | "user" | "employer" } | null;

const EASE = [0.22, 1, 0.36, 1] as const;

const mobileLinks = [
  ...nav.map((n) => ({ href: n.href, label: n.label })),
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ account }: { account?: Account }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const closed = "circle(0% at calc(100% - 2.6rem) 2.6rem)";
  const opened = reduced ? "circle(150% at 50% 50%)" : "circle(145% at calc(100% - 2.6rem) 2.6rem)";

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
        <nav className="desktop-nav" aria-label="Main">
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
          className={`nav-toggle ${open ? "is-open" : ""}`}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={{ clipPath: closed }}
            animate={{ clipPath: opened }}
            exit={{ clipPath: closed }}
            transition={{ duration: reduced ? 0.2 : 0.6, ease: EASE }}
          >
            <span className="mesh" aria-hidden />
            <span className="mesh-grid" aria-hidden />
            <div className="mm-inner">
              <nav aria-label="Mobile">
                {mobileLinks.map((item, i) => (
                  <motion.div
                    key={item.href}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 20, opacity: 0 }}
                    transition={{ duration: 0.5, ease: EASE, delay: 0.12 + i * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      className={`mm-link ${pathname === item.href ? "active" : ""}`}
                    >
                      <span className="mm-index">{String(i + 1).padStart(2, "0")}</span>
                      <span className="mm-label">{item.label}</span>
                      <Arrow />
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <motion.div
                className="mm-foot"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.5 }}
              >
                {account ? (
                  <Link className="button lg" href="/portal">
                    Open workspace <Arrow />
                  </Link>
                ) : (
                  <>
                    <Link className="button lg" href="/signup">
                      Get started <Arrow />
                    </Link>
                    <Link className="mm-signin" href="/login">
                      Sign in
                    </Link>
                  </>
                )}
                <div className="mm-meta">
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                  <ThemeToggle />
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
